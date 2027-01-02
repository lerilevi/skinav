// Simulated ski trips on the real resort data: `npm run test:routes`.
// A pretend skier follows (or leaves) hundreds of routes with GPS that is as
// bad as on a real mountain, and the app must always know where they are.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { GeoPoint, ResortData } from '../types.ts';
import {
  angleBetween,
  bearing,
  buildNetwork,
  findEasiest,
  findRoute,
  MAX_START,
  metresBetween,
  nearestOn,
  startsFrom,
  type Level,
  type Route,
} from './engine.ts';
import { placesOf, searchPlaces } from './places.ts';
import { advance, progressAt, trackOf, turnBetween, type Fix, type Progress, type Track } from './progress.ts';

const data = JSON.parse(
  readFileSync(new URL('../data/osm/les-3-vallees.json', import.meta.url), 'utf8'),
) as ResortData;
const net = buildNetwork(data);
const places = placesOf(net);
// The trips are split over several processes: see test:routes in package.json.
const PARTS = Number(process.env.PARTS ?? 1);
const PART = Number(process.env.PART ?? 0);
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced', 'expert'];

// The same "random" numbers every time, so a failure can be repeated.
function dice(seed: number) {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const normal = () => Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next());
  return { next, normal, pick: <T>(all: T[]) => all[Math.floor(next() * all.length)] };
}
type Dice = ReturnType<typeof dice>;

const moved = (p: readonly number[], east: number, north: number): [number, number] => [
  p[0] + east / (111_195 * Math.cos((p[1] * Math.PI) / 180)),
  p[1] + north / 111_195,
];
const names = (r: Route) => r.steps.map((s) => `${s.kind} ${s.name ?? '-'}`).join(' > ');

function pointOn(path: GeoPoint[], metres: number): GeoPoint {
  let gone = 0;
  for (let i = 1; i < path.length; i++) {
    const d = metresBetween(path[i - 1], path[i]);
    if (gone + d >= metres) {
      const t = d > 0 ? (metres - gone) / d : 0;
      return [0, 1, 2].map((k) => path[i - 1][k] + (path[i][k] - path[i - 1][k]) * t) as GeoPoint;
    }
    gone += d;
  }
  return path[path.length - 1];
}

/** GPS whose error drifts slowly, like the real thing. */
function gps(d: Dice, size: number) {
  let e = d.normal() * size;
  let n = d.normal() * size;
  return (p: readonly number[], time: number, heading: number | null = null, speed = 0): Fix => {
    e = e * 0.9 + d.normal() * size * 0.44;
    n = n * 0.9 + d.normal() * size * 0.44;
    return { at: moved(p, e, n), accuracy: size * (1 + d.next()), time, heading, speed };
  };
}

function someRoutes(count: number, seed: number): { route: Route; level: Level }[] {
  const d = dice(seed);
  const out: { route: Route; level: Level }[] = [];
  while (out.length < count) {
    const level = d.pick(LEVELS);
    const route = findRoute(net, d.pick(places).point, d.pick(places).point, { level });
    if (route && route.metres > 800) out.push({ route, level });
  }
  return out;
}

test('someone who follows the route is never told they left it', () => {
  let fixes = 0;
  let back = 0;
  let worse = 0;
  let longest = 0;
  const trips = someRoutes(400, 1).filter((_, n) => n % PARTS === PART);
  trips.forEach(({ route }, n) => {
    const d = dice(1000 + n);
    const track = trackOf(route);
    const read = gps(d, 4 + d.next() * 8);
    let now: Progress = progressAt(track, 0, 'joining', 0);
    let time = 0;
    let truth = 0;
    let step = 0;
    let quiet = 0;
    let wrong = 0;
    while (truth < track.total) {
      const at = route.steps[track.ends.findIndex((end) => end > truth)] ?? route.steps[route.steps.length - 1];
      const dt = 1 + Math.floor(d.next() * 2);
      time += dt * 1000;
      truth += (dt * at.metres) / Math.max(1, at.seconds) * (0.6 + d.next());
      // The phone is in a pocket or a tunnel: no positions for a while.
      if (quiet > 0) {
        quiet -= dt;
        continue;
      }
      if (d.next() < 0.002) quiet = 30 + d.next() * 240;
      const p = pointOn(track.path, truth);
      // Skiers swing from side to side across the slope.
      const swing = at.kind === 'run' ? Math.sin(time / 4000) * 18 : 0;
      const ahead = bearing(p, pointOn(track.path, truth + 10)) * (Math.PI / 180);
      const real = moved(p, Math.cos(ahead) * swing, -Math.sin(ahead) * swing);
      // Now and then one position is completely wrong.
      const moving = d.next() < 0.9 && at.kind !== 'walk';
      const course = (bearing(p, pointOn(track.path, truth + 10)) + d.normal() * 25 + 360) % 360;
      const fix = read(
        d.next() < 0.01 ? moved(real, 200, 150) : real,
        time,
        moving ? course : null,
        at.metres / Math.max(1, at.seconds),
      );
      const shown = now;
      now = advance(track, now, fix);
      fixes++;
      const say = `route ${n} at ${Math.round(truth)} of ${Math.round(track.total)} m: ${names(route)}`;
      assert.notEqual(now.state, 'off', `Wrongly off the route, ${say}`);
      // After a gap one bad position can mislead it, but never for long.
      wrong = Math.abs(now.along - truth) > 250 ? wrong + 1 : 0;
      longest = Math.max(longest, wrong);
      assert.ok(wrong <= 12, `${wrong} positions in the wrong place (${Math.round(now.along)} m), ${say}`);
      if (now.step < step) {
        back++;
        if (Math.abs(now.along - truth) > Math.abs(shown.along - truth) + 30) worse++;
      }
      step = now.step;
      if (now.state === 'arrived') break;
    }
    // Standing at the end for a quarter of a minute.
    for (let i = 0; i < 15; i++) now = advance(track, now, read(track.path[track.path.length - 1], (time += 1000)));
    assert.equal(now.state, 'arrived', `Never arrived, route ${n}: ${names(route)}`);
    assert.ok(truth > track.total - 300, `Arrived ${Math.round(track.total - truth)} m too early: ${names(route)}`);
  });
  console.log(`${fixes} positions on ${trips.length} trips: never off the route, ${back} steps back (${worse} of them wrong), lost for ${longest} at most`);
  // Going back a step is only right when it corrects a mistake.
  // Measured: about one in 40 trips, put right within a position or two.
  assert.ok(worse <= trips.length / 20, `${worse} times wrongly back to an earlier step`);
});

test('a wrong turn is noticed, and the new route starts from there', () => {
  let noticed = 0;
  let slowest = 0;
  someRoutes(400, 2).forEach(({ route, level }, n) => {
    const d = dice(5000 + n);
    const track = trackOf(route);
    // Ski half the route, then take another run that leaves it.
    const half = track.total * (0.2 + d.next() * 0.6);
    const here = pointOn(track.path, half);
    const wrong = data.runs.find((r) => {
      if (r.kind !== 'line' || metresBetween(r.path[0], here) > 400) return false;
      const end = r.path[r.path.length - 1];
      return distanceTo(track, end) > 300;
    });
    if (wrong?.kind !== 'line') return;
    const read = gps(d, 8);
    let time = 0;
    let now = advance(track, progressAt(track, half, 'on', 0), read(here, 0));
    const length = wrong.path.reduce((sum, p, i) => sum + (i ? metresBetween(wrong.path[i - 1], p) : 0), 0);
    let farSince = 0;
    for (let gone = 0; gone < length + 400 && now.state !== 'off'; gone += 7) {
      time += 1000;
      const p = pointOn(wrong.path, gone);
      now = advance(track, now, read(p, time));
      if (!farSince && distanceTo(track, p) > 120) farSince = time;
    }
    if (now.state === 'arrived') return;
    assert.equal(now.state, 'off', `Wrong turn not noticed, trip ${n}: ${names(route)}, wrong run ${wrong.name}`);
    noticed++;
    if (farSince) slowest = Math.max(slowest, time - farSince);
    const at = pointOn(wrong.path, (time / 1000) * 7);
    const starts = startsFrom(net, { at: [at[0], at[1]], accuracy: 10 });
    assert.ok(starts.length > 0, 'No way to start again');
    const again = findRoute(net, starts, lastPoint(route), { level });
    if (again) assert.ok(metresBetween(again.steps[0].path[0], at) <= MAX_START, `New route starts far away: ${names(again)}`);
  });
  console.log(`${noticed} wrong turns noticed, at most ${slowest / 1000} s after being 120 m away`);
  assert.ok(noticed > 150, `Only ${noticed} wrong turns tried`);
  assert.ok(slowest <= 15_000, `Took ${slowest / 1000} s`);
});
const distanceTo = (track: Track, p: GeoPoint) => nearestOn(p, track.path).metres;
const ends = new Map(net.points.map((p, i) => [p.join(), i]));
const lastPoint = (route: Route) => {
  const path = route.steps[route.steps.length - 1].path;
  return ends.get(path[path.length - 1].join())!;
};

test('a route can start anywhere on the mountain', () => {
  const d = dice(3);
  let tried = 0;
  let found = 0;
  const lines = data.runs.filter((r) => r.kind === 'line');
  for (let n = 0; n < 1500; n++) {
    const run = d.pick(lines);
    const p = d.pick(run.path);
    const at = moved(p, d.normal() * 30, d.normal() * 30);
    const starts = startsFrom(net, { at, accuracy: 15 });
    assert.ok(starts.length > 0, `Nothing near ${run.name}`);
    for (const s of starts) {
      let here: readonly number[] = at;
      for (const leg of s.legs) {
        assert.ok(metresBetween([here[0], here[1], 0], leg.a) < 25, 'Jump at the start');
        here = leg.b;
        if (leg.edge.kind === 'run' && !(data.runs[leg.edge.index] as { twoWay: boolean }).twoWay)
          assert.ok(leg.edge.rise < 15, `Starts ${Math.round(leg.edge.rise)} m up a one-way run`);
      }
      assert.ok(metresBetween([here[0], here[1], 0], net.points[s.point]) < 1, 'Start does not join the network');
    }
    const to = d.pick(places).point;
    const level = d.pick(LEVELS);
    const route = findRoute(net, starts, to, { level });
    tried++;
    if (!route) continue;
    found++;
    assert.ok(metresBetween(route.steps[0].path[0], [at[0], at[1], 0]) < 25, 'Starts somewhere else');
    route.steps.forEach((s, i) => {
      if (i) assert.ok(metresBetween(route.steps[i - 1].path.at(-1)!, s.path[0]) < 1, `Gap before step ${i}`);
    });
  }
  console.log(`${found} of ${tried} routes from a random position`);
  assert.ok(found / tried > 0.9, `${found} of ${tried}`);
});

test('someone on a lift starts from the top of it', () => {
  for (const [i, lift] of data.lifts.entries()) {
    const [a, b] = [lift.path[0], lift.path[lift.path.length - 1]];
    const length = metresBetween(a, b);
    if (length < 300 || lift.twoWay) continue;
    const total = lift.path.reduce((sum, p, k) => sum + (k ? metresBetween(lift.path[k - 1], p) : 0), 0);
    const p = pointOn(lift.path, total / 2);
    const heading = bearing(p, pointOn(lift.path, total / 2 + 20));
    const starts = startsFrom(net, { at: [p[0], p[1]], accuracy: 8, heading, speed: 4 });
    assert.equal(starts.length, 1, `${lift.name}`);
    assert.equal(starts[0].legs[0].edge.kind, 'lift', `${lift.name ?? i}`);
    // Skiing down under the same lift is not riding it.
    const down = startsFrom(net, { at: [p[0], p[1]], accuracy: 8, heading: (heading + 180) % 360, speed: 9 });
    assert.ok(down.every((s) => s.legs.every((l) => l.edge.index !== i || l.edge.kind !== 'lift')));
  }
});

test('far away from the resort there is no start', () => {
  assert.equal(startsFrom(net, { at: [2.35, 48.85], accuracy: 10 }).length, 0);
});

test('the easiest route is never harder than the fastest', () => {
  const d = dice(4);
  const rank = ['novice', 'easy', 'intermediate', 'advanced', 'expert'];
  const hardest = (r: Route) =>
    Math.max(0, ...r.steps.map((s) => (s.kind === 'run' ? (s.difficulty ? rank.indexOf(s.difficulty) : 3) : 0)));
  for (let n = 0; n < 400; n++) {
    const [a, b] = [d.pick(places).point, d.pick(places).point];
    const level = d.pick(LEVELS);
    const fast = findRoute(net, a, b, { level });
    const easy = findEasiest(net, a, b, { level });
    assert.equal(!easy, !fast || !!fast.harderThanLevel);
    if (!fast || !easy) continue;
    assert.ok(hardest(easy) <= hardest(fast));
    assert.ok(easy.seconds >= fast.seconds - 1);
  }
});

test('destinations can be found and reached', () => {
  assert.equal(new Set(places.map((p) => p.id)).size, places.length, 'Two places share an ID');
  assert.equal(searchPlaces(places, 'cote brune')[0].name, 'Côte Brune');
  assert.equal(searchPlaces(places, 'saulire')[0].name.startsWith('Saulire'), true);
  assert.equal(searchPlaces(places, 'zzzz').length, 0);
  const from = places.find((p) => p.name === 'Saulire 1')!.point;
  const lost = places.filter((p) => !findRoute(net, from, p.point, { level: 'expert' }));
  console.log(`${places.length} destinations, no way to ${lost.length}: ${lost.map((p) => p.name).join(', ')}`);
  assert.ok(lost.length / places.length < 0.08, `${lost.length} can't be reached`);
});

test('left and right', () => {
  const step = (path: GeoPoint[]) => ({ kind: 'run', index: 0, metres: 0, rise: 0, seconds: 0, path }) as never;
  const south = step([[6.5, 45.4, 0], [6.5, 45.399, 0]]);
  assert.equal(turnBetween(south, step([[6.5, 45.399, 0], [6.501, 45.399, 0]])), 'left');
  assert.equal(turnBetween(south, step([[6.5, 45.399, 0], [6.499, 45.399, 0]])), 'right');
  assert.equal(turnBetween(south, step([[6.5, 45.399, 0], [6.5, 45.398, 0]])), null);
  assert.equal(Math.round(angleBetween(350, 20)), 30);
});
