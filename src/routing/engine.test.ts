// Route tests on the real resort data: `npm run test:routes`.
// They check rules that every route must obey, on tens of thousands of routes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { ResortData, RunDifficulty } from '../types.ts';
import { buildNetwork, findRoute, metresBetween, type Level, type Route } from './engine.ts';

const data = JSON.parse(
  readFileSync(new URL('../data/osm/les-3-vallees.json', import.meta.url), 'utf8'),
) as ResortData;
const net = buildNetwork(data);
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced', 'expert'];
const ALLOWED: Record<Level, (RunDifficulty | undefined)[]> = {
  beginner: ['novice'],
  intermediate: ['novice', 'easy'],
  advanced: ['novice', 'easy', 'intermediate'],
  expert: ['novice', 'easy', 'intermediate', 'advanced', undefined],
};

const bottom = (name: string) => {
  const i = data.lifts.findIndex((l) => l.name === name);
  assert.notEqual(i, -1, `No lift called ${name}`);
  return net.liftPoints[i][0];
};
const lifts = (r: Route) => r.steps.filter((s) => s.kind === 'lift').map((s) => s.name);
const text = (r: Route) => r.steps.map((s) => `${s.kind} ${s.name ?? '-'} (${s.difficulty ?? s.liftType ?? ''})`).join(' > ');

/** Rules for every single route. */
function check(route: Route, from: number, to: number, level: Level) {
  const say = text(route);
  const all = route.steps.flatMap((s) => s.path);
  assert.ok(metresBetween(all[0], net.points[from]) < 0.5, `Wrong start: ${say}`);
  assert.ok(metresBetween(all[all.length - 1], net.points[to]) < 0.5, `Wrong end: ${say}`);
  route.steps.forEach((s, i) => {
    if (i > 0) {
      const before = route.steps[i - 1].path;
      assert.ok(metresBetween(before[before.length - 1], s.path[0]) < 0.5, `Jump before step ${i}: ${say}`);
    }
    assert.ok(Number.isFinite(s.seconds) && s.seconds >= 0, `Bad time: ${say}`);
    if (s.kind === 'walk') assert.ok(s.metres <= 300, `${Math.round(s.metres)} m on foot: ${say}`);
    if (s.kind === 'walk') assert.ok(s.rise <= 20, `${Math.round(s.rise)} m climb on foot: ${say}`);
    if (s.kind === 'run') {
      assert.notEqual(s.difficulty, 'freeride', `Off-piste: ${say}`);
      if (!route.harderThanLevel)
        assert.ok(ALLOWED[level].includes(s.difficulty), `${s.difficulty} for a ${level}: ${say}`);
    }
  });
}

test('the network covers the resort', () => {
  assert.ok(net.points.length > 10_000);
  assert.equal(net.liftPoints.length, data.lifts.length);
});

// Every lift to every other lift, at every level: about 112,000 routes, in
// eight groups that run as separate processes (see package.json): each level
// twice, starting from the lifts with an even and an odd number.
const PART = Number(process.env.PART ?? -1);
[0, 1, 2, 3, 4, 5, 6, 7].forEach((part) => {
  const level = LEVELS[part >> 1];
  test(`every lift to every lift, ${level} ${(part % 2) + 1}/2`, { skip: PART >= 0 && PART !== part }, () => {
    let found = 0;
    let none = 0;
    let harder = 0;
    const n = data.lifts.length;
    for (let a = part % 2; a < n; a += 2) {
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        const from = net.liftPoints[a][0];
        const to = net.liftPoints[b][0];
        const route = findRoute(net, from, to, { level });
        if (!route) {
          none++;
          continue;
        }
        check(route, from, to, level);
        if (route.harderThanLevel) harder++;
        found++;
      }
    }
    console.log(`${level}: ${found} routes, ${harder} need a harder run, ${none} without a way`);
    assert.ok(none / (found + none) < 0.08, `${none} of ${found + none} without a way`);
  });
});

test('closed lifts and runs are never used', { skip: PART > 0 }, () => {
  for (const [a, b] of [['Saulire 1', 'Funitel Péclet'], ['Verdons', 'Saulire 1'], ['Cime Caron', 'Praz']]) {
    const first = findRoute(net, bottom(a), bottom(b), { level: 'advanced' });
    assert.ok(first);
    for (const step of first.steps) {
      if (step.kind === 'walk') continue;
      const closedLifts = new Set(step.kind === 'lift' ? [step.index] : []);
      const closedRuns = new Set(step.kind === 'run' ? [step.index] : []);
      const other = findRoute(net, bottom(a), bottom(b), { level: 'advanced', closedLifts, closedRuns });
      if (!other) continue;
      check(other, bottom(a), bottom(b), 'advanced');
      assert.ok(other.seconds >= first.seconds - 1, 'A closure can never make a route faster');
      for (const s of other.steps) assert.ok(!(s.kind === step.kind && s.index === step.index), `Uses closed ${s.name}`);
    }
  }
});

test('a detour is never faster than the direct route', { skip: PART > 0 }, () => {
  const ids = net.liftPoints.map((p) => p[0]).filter((_, i) => i % 9 === 0);
  const time = (a: number, b: number) =>
    a === b ? 0 : (findRoute(net, a, b, { level: 'expert' })?.seconds ?? Infinity);
  for (const a of ids) for (const b of ids) for (const via of ids.slice(0, 5)) {
    const direct = time(a, b);
    const detour = time(a, via) + time(via, b);
    assert.ok(direct <= detour + 1, `${direct} > ${detour}`);
  }
});

test('known trips between the valleys', { skip: PART > 0 }, () => {
  const trip = (a: string, b: string, level: Level = 'intermediate') => {
    const r = findRoute(net, bottom(a), bottom(b), { level });
    assert.ok(r, `${a} to ${b}`);
    return { r, minutes: r.seconds / 60 };
  };
  const toValThorens = trip('Saulire 1', 'Funitel Péclet');
  assert.ok(lifts(toValThorens.r).includes('Côte Brune'), text(toValThorens.r));
  assert.ok(toValThorens.minutes > 35 && toValThorens.minutes < 100, `${toValThorens.minutes} min`);
  const toCourchevel = trip('Saulire 1', 'Verdons');
  assert.ok(toCourchevel.minutes > 20 && toCourchevel.minutes < 60, `${toCourchevel.minutes} min`);
  trip('Verdons', 'Saulire 1');
  trip('Funitel Péclet', 'Saulire 1');
});
