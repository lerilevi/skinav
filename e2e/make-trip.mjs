// Plans a short real ski trip for the robot: positions along a route, and the
// same trip with a wrong turn. Uses the app's own engine, so it stays right
// when the map data changes. Prints JSON.
import { readFileSync } from 'node:fs';

import { buildNetwork, findRoute, metresBetween, nearestOn, startsFrom } from '../src/routing/engine.ts';
import { placesOf } from '../src/routing/places.ts';
import { instruction } from '../src/routing/words.ts';

const data = JSON.parse(readFileSync(new URL('../src/data/osm/les-3-vallees.json', import.meta.url)));
const net = buildNetwork(data);
const places = placesOf(net);
const level = 'intermediate'; // what a new account starts with
const unique = places.filter((p) => places.filter((q) => q.name.includes(p.name)).length === 1);

/** A position every `gap` metres. */
function walkAlong(path, gap) {
  const out = [path[0]];
  let left = gap;
  for (let i = 1; i < path.length; i++) {
    let [a, b] = [path[i - 1], path[i]];
    let d = metresBetween(a, b);
    while (d >= left) {
      const t = left / d;
      a = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
      out.push(a);
      d -= left;
      left = gap;
    }
    left -= d;
  }
  return [...out, path[path.length - 1]];
}
const short = (points) => points.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]);

/** A run that starts on the first step and soon is far from the whole route. */
function wrongTurn(route) {
  const first = route.steps[0].path;
  const all = route.steps.flatMap((s) => s.path);
  for (const run of data.runs) {
    if (run.kind !== 'line' || run.twoWay) continue;
    const leave = nearestOn(run.path[0], first);
    if (leave.metres > 25 || leave.segment < 1) continue;
    const away = walkAlong(run.path, 20);
    const far = away.findIndex((p) => nearestOn(p, all).metres > 150);
    if (far < 0 || far * 20 > 900) continue;
    const end = away.slice(0, far + 15);
    if (!end.slice(far).every((p) => nearestOn(p, all).metres > 120)) continue;
    return [...walkAlong([...first.slice(0, leave.segment + 1), leave.at], 20), ...end];
  }
  return null;
}

for (const from of unique) {
  for (const to of unique) {
    if (from === to || metresBetween(from.at, to.at) > 2000) continue;
    const at = [from.at[0], from.at[1]];
    const route = findRoute(net, startsFrom(net, { at, accuracy: 5 }), to.point, { level });
    if (!route || route.harderThanLevel || route.metres < 1400 || route.metres > 2400) continue;
    const kinds = route.steps.filter((s) => s.metres > 150).map((s) => s.kind);
    if (!kinds.includes('lift') || kinds.filter((k) => k === 'run').length < 2) continue;
    if (route.steps[0].kind !== 'run') continue;
    const wrong = wrongTurn(route);
    if (!wrong) continue;
    const steps = route.steps.map((s, i) => ({
      says: instruction(route, i, to),
      long: s.metres > 150,
      points: short(walkAlong(s.path, 20)),
    }));
    console.log(JSON.stringify({ from: from.name, to: to.name, steps, wrong: short(wrong) }));
    process.exit(0);
  }
}
console.error('No trip found for the robot');
process.exit(1);
