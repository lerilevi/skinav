import type { GeoPoint, ResortData, RunDifficulty, RunLine } from '../types';
import { metresBetween, type Network } from './engine.ts';

// ── Destinations ─────────────────────────────────────────────────────────
// Everything with a name that someone can ask the way to. A lift means the
// station where you get on; a run means the top of it.

export interface Place {
  /** Built from the OpenStreetMap ID, so it survives a data update. */
  id: string;
  kind: 'lift' | 'run' | 'spot';
  name: string;
  liftType?: string;
  difficulty?: RunDifficulty;
  at: GeoPoint;
  /** The nearest lift, to tell two runs with the same name apart. */
  near?: string;
  /** Network point to go to, or to start from. */
  point: number;
}

const HARD: (RunDifficulty | undefined)[] = ['novice', 'easy', 'intermediate', undefined, 'advanced', 'expert'];
const SAME_RUN = 700; // metres: pieces closer than this are one run

export function placesOf(net: Network): Place[] {
  const { data } = net;
  const places: Place[] = [];
  data.lifts.forEach((lift, i) => {
    if (!lift.name) return;
    places.push({
      id: `lift:${lift.osm[0]}`,
      kind: 'lift',
      name: lift.name,
      liftType: lift.type,
      at: lift.path[0],
      point: net.liftPoints[i][0],
      near: nearestLift(data, lift.path[0], lift.name),
    });
  });

  const byName = new Map<string, number[]>();
  data.runs.forEach((run, i) => {
    const name = run.name ?? run.ref;
    // Off-piste runs are never offered: the engine doesn't route over them.
    if (run.kind !== 'line' || !name || run.difficulty === 'freeride' || run.difficulty === 'extreme') return;
    byName.set(name, [...(byName.get(name) ?? []), i]);
  });
  for (const [name, all] of byName) {
    for (const pieces of groupsOf(data, all)) {
      const line = (i: number) => data.runs[i] as RunLine;
      const top = pieces.reduce((a, b) => (line(b).path[0][2] > line(a).path[0][2] ? b : a));
      const hardest = pieces.reduce((a, b) =>
        HARD.indexOf(line(b).difficulty) > HARD.indexOf(line(a).difficulty) ? b : a,
      );
      places.push({
        id: `run:${line(top).osm[0]}:${name}`,
        kind: 'run',
        name,
        difficulty: line(hardest).difficulty,
        at: line(top).path[0],
        point: net.runPoints[top][0],
        near: nearestLift(data, line(top).path[0]),
      });
    }
  }
  return places.sort((a, b) => a.name.localeCompare(b.name));
}

/** Two valleys can use the same name: split pieces that are far apart. */
function groupsOf(data: ResortData, runs: number[]): number[][] {
  const path = (i: number) => (data.runs[i] as RunLine).path;
  const touches = (a: number, b: number) =>
    path(a).some((p) => path(b).some((q) => metresBetween(p, q) < SAME_RUN));
  const groups: number[][] = [];
  for (const run of runs) {
    const mine = groups.filter((g) => g.some((other) => touches(run, other)));
    for (const g of mine) groups.splice(groups.indexOf(g), 1);
    groups.push([run, ...mine.flat()]);
  }
  return groups;
}

function nearestLift(data: ResortData, at: GeoPoint, except?: string): string | undefined {
  let best = 1500;
  let name: string | undefined;
  for (const lift of data.lifts) {
    if (!lift.name || lift.name === except) continue;
    for (const end of [lift.path[0], lift.path[lift.path.length - 1]]) {
      const metres = metresBetween(at, end);
      if (metres < best) {
        best = metres;
        name = lift.name;
      }
    }
  }
  return name;
}

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Finds "Cote Brune" when it is written "Côte Brune". Best matches first. */
export function searchPlaces(places: Place[], text: string): Place[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return places;
  const whole = words.join(' ');
  return places
    .map((place) => ({ place, name: plain(place.name) }))
    .filter(({ name }) => words.every((w) => name.includes(w)))
    .sort((a, b) => Number(b.name.startsWith(whole)) - Number(a.name.startsWith(whole)))
    .map(({ place }) => place);
}
