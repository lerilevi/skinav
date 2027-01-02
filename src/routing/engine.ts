import type { GeoPoint, Lift, ResortData, RunDifficulty, RunLine } from '../types';

// ── Routing engine ───────────────────────────────────────────────────────
// Turns a resort's runs and lifts into a network and finds the fastest way
// through it. Pure code without React or network access, so it works offline
// and can be tested on thousands of routes (see engine.test.ts).
//
// Map data has gaps: a run often ends some metres away from the lift queue.
// Links close those gaps, but only where a person could really walk or slide.

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';

/** What each level skis. Unmapped difficulty is never offered as easy. */
const RANK: Record<RunDifficulty, number> = {
  novice: 0,
  easy: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
  extreme: 5,
  freeride: 5,
};
const UNKNOWN_RANK = 3;
const MAX_RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2, expert: 3 };

// Average speeds in metres per second, with short stops included.
const SKI_SPEED: Record<Level, number> = { beginner: 3.2, intermediate: 5.5, advanced: 7.5, expert: 8.5 };
const FLAT_SPEED = 2;
const WALK_SPEED = 0.9;
const LIFT_SPEED: Record<string, number> = {
  gondola: 5,
  cable_car: 8,
  funicular: 8,
  chair_lift: 3.5,
  platter: 3,
  drag_lift: 3,
  't-bar': 3,
  rope_tow: 2,
  magic_carpet: 0.7,
};
const LIFT_WAIT: Record<string, number> = { cable_car: 420, funicular: 420, gondola: 180, chair_lift: 180 };
const DEFAULT_WAIT = 60;
// Each change costs a little extra, so that simple routes win over fiddly ones.
const CHANGE = 12;

const LINK = 50; // metres: gaps that are closed everywhere
const LONG_LINK = 150; // only for a lift station or run end that would be cut off
const CROSSING = 15; // metres: two runs this close to each other are connected
const MAX_CLIMB = 10; // metres of walking uphill in one link
const SHORT = 80; // metres: nameless pieces below this get no instruction of their own

interface Edge {
  to: number;
  kind: 'run' | 'lift' | 'walk';
  /** Index in data.runs or data.lifts. */
  index: number;
  metres: number;
  /** Negative means down. */
  rise: number;
  /** Already sitting on this lift, so there is no queue. */
  riding?: true;
}

/** One piece of a route: an edge with its two ends. */
interface Leg {
  a: GeoPoint;
  b: GeoPoint;
  edge: Edge;
}

/** A way into the network from somewhere that is not a network point. */
export interface Start {
  point: number;
  legs: Leg[];
}

export interface Network {
  data: ResortData;
  points: GeoPoint[];
  edges: Edge[][];
  /** Network points of each run line, in order. Empty for areas. */
  runPoints: number[][];
  /** Network points of each lift, one per station, in the direction of travel. */
  liftPoints: number[][];
  grid: Grid;
  /** Network point of a corner in a run's drawn line. */
  runCorner: (run: number, corner: number) => number;
}

export interface Step {
  kind: 'run' | 'lift' | 'walk';
  /** Index in data.runs or data.lifts of the first part. */
  index: number;
  name?: string;
  difficulty?: RunDifficulty;
  liftType?: string;
  metres: number;
  rise: number;
  seconds: number;
  path: GeoPoint[];
}

export interface Route {
  steps: Step[];
  seconds: number;
  metres: number;
  /** Set when there is no way at the chosen level: the hardest run on this route. */
  harderThanLevel?: RunDifficulty | 'unknown';
}

const RAD = Math.PI / 180;
export function metresBetween(a: GeoPoint, b: GeoPoint): number {
  const x = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD);
  return Math.hypot(x, b[1] - a[1]) * 111_195;
}

/** Closest point to p on the segment a–b, as a fraction from a to b. */
function project(p: GeoPoint, a: GeoPoint, b: GeoPoint): number {
  const k = Math.cos(p[1] * RAD);
  const dx = (b[0] - a[0]) * k;
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  if (length === 0) return 0;
  return Math.max(0, Math.min(1, (((p[0] - a[0]) * k) * dx + (p[1] - a[1]) * dy) / length));
}
function between(a: GeoPoint, b: GeoPoint, t: number): GeoPoint {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const rankOf = (d?: RunDifficulty) => (d ? RANK[d] : UNKNOWN_RANK);

const isLine = (r: ResortData['runs'][number]): r is RunLine => r.kind === 'line';

// ── Building the network ─────────────────────────────────────────────────

/** Segments of all runs in a grid, so that nearby ones are found quickly. */
class Grid {
  private cells = new Map<string, [number, number][]>();
  private size = 0.0015; // degrees, about 120–165 m
  private runs: ResortData['runs'];
  constructor(runs: ResortData['runs']) {
    this.runs = runs;
    runs.forEach((run, r) => {
      if (!isLine(run)) return;
      for (let s = 0; s + 1 < run.path.length; s++) {
        for (const key of this.keys(run.path[s], run.path[s + 1])) {
          const cell = this.cells.get(key);
          if (cell) cell.push([r, s]);
          else this.cells.set(key, [[r, s]]);
        }
      }
    });
  }
  private *keys(a: GeoPoint, b: GeoPoint, pad = 0) {
    const c = (v: number) => Math.floor(v / this.size);
    for (let x = c(Math.min(a[0], b[0])) - pad; x <= c(Math.max(a[0], b[0])) + pad; x++)
      for (let y = c(Math.min(a[1], b[1])) - pad; y <= c(Math.max(a[1], b[1])) + pad; y++) yield `${x},${y}`;
  }
  /** Nearest spot on each run within `radius` metres. */
  near(p: GeoPoint, radius: number): { run: number; segment: number; t: number; at: GeoPoint; metres: number }[] {
    const best = new Map<number, { run: number; segment: number; t: number; at: GeoPoint; metres: number }>();
    for (const key of this.keys(p, p, Math.ceil(radius / 110))) {
      for (const [run, segment] of this.cells.get(key) ?? []) {
        const path = (this.runs[run] as RunLine).path;
        const t = project(p, path[segment], path[segment + 1]);
        const at = between(path[segment], path[segment + 1], t);
        const metres = metresBetween(p, at);
        if (metres <= radius && metres < (best.get(run)?.metres ?? Infinity))
          best.set(run, { run, segment, t, at, metres });
      }
    }
    return [...best.values()].sort((a, b) => a.metres - b.metres);
  }
}

/** Could a person get from a to b without climbing far or falling off something? */
function walkable(a: GeoPoint, b: GeoPoint, metres: number): boolean {
  const rise = b[2] - a[2];
  return rise <= MAX_CLIMB && Math.abs(rise) <= Math.max(4, metres * 0.6);
}

export function buildNetwork(data: ResortData): Network {
  const points: GeoPoint[] = [];
  const edges: Edge[][] = [];
  const add = (p: GeoPoint) => {
    points.push(p);
    edges.push([]);
    return points.length - 1;
  };
  const grid = new Grid(data.runs);

  // Every run needs a network point wherever something joins it. Collect those
  // spots first, then cut each run into pieces at its corners and joins.
  const joins: { segment: number; t: number; id: number }[][] = data.runs.map(() => []);
  const corner: number[][] = data.runs.map((run) => (isLine(run) ? run.path.map(add) : []));
  const links: [number, number, number][] = []; // from, to, metres
  const joinAt = (h: { run: number; segment: number; t: number; at: GeoPoint }) => {
    if (h.t <= 0.001) return corner[h.run][h.segment];
    if (h.t >= 0.999) return corner[h.run][h.segment + 1];
    const id = add(h.at);
    joins[h.run].push({ segment: h.segment, t: h.t, id });
    return id;
  };
  const link = (from: number, to: number) => {
    const metres = metresBetween(points[from], points[to]);
    if (walkable(points[from], points[to], metres)) links.push([from, to, metres]);
  };

  // Lifts: one point per station. Without mapped stations: both ends.
  const liftPoints = data.lifts.map((lift) => stationsOf(lift).map((s) => add(s.at)));

  // Runs that touch or pass close to each other.
  data.runs.forEach((run, r) => {
    if (!isLine(run)) return;
    run.path.forEach((p, i) => {
      const end = i === 0 || i === run.path.length - 1;
      for (const hit of grid.near(p, end ? LINK : CROSSING)) {
        if (hit.run === r) continue;
        const other = joinAt(hit);
        if (i > 0 || !end) link(corner[r][i], other);
        if (i < run.path.length - 1) link(other, corner[r][i]);
      }
    });
  });

  // Lift stations to runs and to other lifts.
  const stations = data.lifts.flatMap((lift, l) =>
    stationsOf(lift).map((s, i) => ({ id: liftPoints[l][i], lift: l, ...s })),
  );
  for (const s of stations) {
    for (const hit of grid.near(s.at, LINK)) {
      const spot = joinAt(hit);
      if (s.board) link(spot, s.id);
      if (s.alight) link(s.id, spot);
    }
    for (const o of stations) {
      if (o.lift !== s.lift && s.alight && o.board && metresBetween(s.at, o.at) <= LONG_LINK) link(s.id, o.id);
    }
  }

  // Stations and run ends that are still cut off: look further away.
  const hasWayOut = new Set(links.map((l) => l[0]));
  const hasWayIn = new Set(links.map((l) => l[1]));
  for (const s of stations) {
    if ((!s.board || hasWayIn.has(s.id)) && (!s.alight || hasWayOut.has(s.id))) continue;
    for (const hit of grid.near(s.at, LONG_LINK).slice(0, 3)) {
      const spot = joinAt(hit);
      if (s.board && !hasWayIn.has(s.id)) link(spot, s.id);
      if (s.alight && !hasWayOut.has(s.id)) link(s.id, spot);
    }
  }
  data.runs.forEach((run, r) => {
    if (!isLine(run)) return;
    const last = corner[r][corner[r].length - 1];
    if (hasWayOut.has(last)) return;
    for (const hit of grid.near(points[last], LONG_LINK).slice(0, 4)) if (hit.run !== r) link(last, joinAt(hit));
    for (const s of stations) if (s.board && metresBetween(points[last], s.at) <= LONG_LINK) link(last, s.id);
  });

  // Edges along the runs.
  const connect = (from: number, to: number, kind: Edge['kind'], index: number, metres: number) =>
    edges[from].push({ to, kind, index, metres, rise: points[to][2] - points[from][2] });
  const runPoints = data.runs.map((run, r) => {
    if (!isLine(run)) return [];
    const order: number[] = [];
    corner[r].forEach((id, segment) => {
      order.push(id);
      joins[r]
        .filter((j) => j.segment === segment)
        .sort((a, b) => a.t - b.t)
        .forEach((j) => order.push(j.id));
    });
    for (let i = 0; i + 1 < order.length; i++) {
      const metres = metresBetween(points[order[i]], points[order[i + 1]]);
      connect(order[i], order[i + 1], 'run', r, metres);
      if (run.twoWay) connect(order[i + 1], order[i], 'run', r, metres);
    }
    return order;
  });

  // Edges along the lifts: from every boarding station to every later exit.
  data.lifts.forEach((lift, l) => {
    const st = stationsOf(lift);
    for (let i = 0; i < st.length; i++)
      for (let j = 0; j < st.length; j++) {
        if (i === j || (j < i && !lift.twoWay)) continue;
        if (lift.twoWay ? true : st[i].board && st[j].alight)
          connect(liftPoints[l][i], liftPoints[l][j], 'lift', l, metresBetween(st[i].at, st[j].at));
      }
  });
  for (const [from, to, metres] of links) connect(from, to, 'walk', -1, metres);

  return { data, points, edges, runPoints, liftPoints, grid, runCorner: (run, i) => corner[run][i] };
}

interface Stop {
  at: GeoPoint;
  board: boolean;
  alight: boolean;
}
function stationsOf(lift: Lift): Stop[] {
  const first = lift.path[0];
  const last = lift.path[lift.path.length - 1];
  const along = (p: GeoPoint) => metresBetween(first, p);
  const middle = lift.stations
    .filter((s) => s.position === 'mid' && along(s.at) > 30 && metresBetween(last, s.at) > 30)
    .sort((a, b) => along(a.at) - along(b.at))
    .map((s) => ({ at: s.at, board: s.board !== false, alight: s.alight !== false }));
  const both = lift.twoWay === true;
  return [
    { at: first, board: true, alight: both },
    ...middle,
    { at: last, board: both, alight: true },
  ];
}

// ── Finding a route ──────────────────────────────────────────────────────

function secondsFor(edge: Edge, net: Network, level: Level): number {
  if (edge.kind === 'walk') return CHANGE + edge.metres / WALK_SPEED + Math.max(0, edge.rise) * 8;
  if (edge.kind === 'run') {
    const steep = edge.metres > 0 ? -edge.rise / edge.metres : 0;
    if (steep < 0) return edge.metres / WALK_SPEED;
    return edge.metres / (steep < 0.04 ? FLAT_SPEED : SKI_SPEED[level]);
  }
  const lift = net.data.lifts[edge.index];
  const whole = metresBetween(lift.path[0], lift.path[lift.path.length - 1]) || 1;
  const ride = lift.durationSec
    ? (lift.durationSec * edge.metres) / whole
    : edge.metres / (LIFT_SPEED[lift.type] ?? 3);
  return edge.riding ? ride : ride + (LIFT_WAIT[lift.type] ?? DEFAULT_WAIT);
}

export interface RouteOptions {
  level: Level;
  /** Indexes in data.runs and data.lifts that are closed. */
  closedRuns?: ReadonlySet<number>;
  closedLifts?: ReadonlySet<number>;
}

/** May this edge be used? */
function allowed(edge: Edge, net: Network, options: RouteOptions, maxRank: number): boolean {
  if (edge.kind === 'lift') return !options.closedLifts?.has(edge.index);
  if (edge.kind === 'run')
    return !options.closedRuns?.has(edge.index) && rankOf(net.data.runs[edge.index].difficulty) <= maxRank;
  return true;
}

// ── Starting from a GPS position ─────────────────────────────────────────

export interface Position {
  at: readonly [number, number];
  /** Metres: how far off the position may be. */
  accuracy: number;
  /** Direction of travel in degrees from north, and metres per second. */
  heading?: number | null;
  speed?: number | null;
}

/** Further than this from every run and lift, the app can't know the way there. */
export const MAX_START = 300;
const ON_RUN = 20; // metres: closer than this counts as standing on the run

export function bearing(a: readonly number[], b: readonly number[]): number {
  const x = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * RAD);
  return (Math.atan2(x, b[1] - a[1]) / RAD + 360) % 360;
}
export const angleBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Nearest spot on a line, and how far along the line that is. */
export function nearestOn(p: GeoPoint, path: GeoPoint[]): { metres: number; segment: number; at: GeoPoint } {
  let best = { metres: Infinity, segment: 0, at: path[0] };
  for (let segment = 0; segment + 1 < path.length; segment++) {
    const at = between(path[segment], path[segment + 1], project(p, path[segment], path[segment + 1]));
    const metres = metresBetween(p, at);
    if (metres < best.metres) best = { metres, segment, at };
  }
  return best;
}

/**
 * The places where someone at this position can join the network. Empty when
 * the nearest run or lift is more than MAX_START away.
 */
export function startsFrom(net: Network, position: Position): Start[] {
  const p: GeoPoint = [position.at[0], position.at[1], 0];
  const riding = ridingLift(net, p, position);
  if (riding) return [riding];

  const starts: Start[] = [];
  const close = Math.min(120, Math.max(40, position.accuracy * 1.5));
  for (const radius of [close, MAX_START]) {
    for (const hit of net.grid.near(p, radius)) {
      const run = net.data.runs[hit.run] as RunLine;
      // The phone's height is too rough to use: take the height of the run.
      const here: GeoPoint = [p[0], p[1], hit.at[2]];
      const walk: Leg[] = hit.metres > ON_RUN ? [legOf(here, hit.at, 'walk', -1)] : [];
      const order = net.runPoints[hit.run];
      const first = order.indexOf(net.runCorner(hit.run, hit.segment));
      // The next network point down the run, and up it where that's allowed.
      let next = first;
      const gone = metresBetween(run.path[hit.segment], hit.at);
      while (next < order.length - 1 && metresBetween(run.path[hit.segment], net.points[order[next]]) < gone - 0.5) next++;
      const join = (id: number) =>
        starts.push({ point: id, legs: [...walk, legOf(hit.at, net.points[id], 'run', hit.run)] });
      join(order[next]);
      if (run.twoWay && next > 0) join(order[next - 1]);
    }
    net.data.lifts.forEach((lift, l) => {
      stationsOf(lift).forEach((station, i) => {
        if (!station.board) return;
        const metres = metresBetween(p, station.at);
        if (metres > radius) return;
        const here: GeoPoint = [p[0], p[1], station.at[2]];
        starts.push({ point: net.liftPoints[l][i], legs: [legOf(here, station.at, 'walk', -1)] });
      });
    });
    if (starts.length > 0) break;
  }
  return starts;
}

const legOf = (a: GeoPoint, b: GeoPoint, kind: Edge['kind'], index: number): Leg => ({
  a,
  b,
  edge: { to: -1, kind, index, metres: metresBetween(a, b), rise: b[2] - a[2] },
});

/** Someone moving along a lift line is on the lift, not on the run below it. */
function ridingLift(net: Network, p: GeoPoint, { heading, speed }: Position): Start | null {
  if (heading == null || heading < 0 || speed == null || speed < 1.2) return null;
  let best: { metres: number; start: Start } | null = null;
  net.data.lifts.forEach((lift, l) => {
    const hit = nearestOn(p, lift.path);
    if (hit.metres > 30 || hit.metres >= (best?.metres ?? Infinity)) return;
    const off = angleBetween(heading, bearing(lift.path[hit.segment], lift.path[hit.segment + 1]));
    const up = off < 25;
    if (!up && !(lift.twoWay && off > 155)) return;
    const stops = stationsOf(lift).map((s, i) => ({ ...s, id: net.liftPoints[l][i] }));
    const end = up ? lift.path[lift.path.length - 1] : lift.path[0];
    const left = metresBetween(hit.at, end);
    if (left < 20) return;
    const exits = stops.filter((s) => s.alight && metresBetween(s.at, end) < left - 20);
    if (!up) exits.reverse();
    const exit = exits[0];
    if (!exit) return;
    const leg = legOf([p[0], p[1], hit.at[2]], exit.at, 'lift', l);
    leg.edge.riding = true;
    best = { metres: hit.metres, start: { point: exit.id, legs: [leg] } };
  });
  return (best as { start: Start } | null)?.start ?? null;
}

/** Network point nearest to a spot someone picked on the map. */
export function nearestPoint(net: Network, at: readonly [number, number], radius = 200): number | null {
  const p: GeoPoint = [at[0], at[1], 0];
  let best = radius;
  let found: number | null = null;
  const look = (id: number) => {
    const metres = metresBetween(p, net.points[id]);
    if (metres < best) {
      best = metres;
      found = id;
    }
  };
  net.runPoints.forEach((ids, r) => {
    const d = net.data.runs[r].difficulty;
    if (!d || rankOf(d) <= RANK.expert) ids.forEach(look);
  });
  net.liftPoints.forEach((ids) => ids.forEach(look));
  return found;
}

/**
 * The gentlest route at this level: no run harder than it has to be. Null when
 * there is none, for example when every way is above the level.
 */
export function findEasiest(net: Network, from: number | Start[], to: number, options: RouteOptions): Route | null {
  for (let rank = 0; rank <= MAX_RANK[options.level]; rank++) {
    const route = search(net, from, to, options, rank);
    if (route) return route;
  }
  return null;
}

/** Fastest route to a network point, or null when there is none. */
export function findRoute(net: Network, from: number | Start[], to: number, options: RouteOptions): Route | null {
  const limit = MAX_RANK[options.level];
  const own = search(net, from, to, options, limit);
  if (own) return own;
  // No way at this level: find the least difficult one, and say so clearly.
  for (let rank = limit + 1; rank <= RANK.expert; rank++) {
    const harder = search(net, from, to, options, rank);
    if (!harder) continue;
    const worst = harder.steps
      .filter((s) => s.kind === 'run')
      .reduce((a, b) => (rankOf(b.difficulty) > rankOf(a.difficulty) ? b : a));
    return { ...harder, harderThanLevel: worst.difficulty ?? 'unknown' };
  }
  return null;
}

function search(net: Network, from: number | Start[], to: number, options: RouteOptions, maxRank: number): Route | null {
  // Every point has two states: 2n, and 2n + 1 for "just came here on foot".
  // From the second one no further walk is allowed, so that two short links
  // can't add up to a long hike.
  const n = net.points.length * 2;
  const best = new Float64Array(n).fill(Infinity);
  const via: (readonly [number, Edge] | undefined)[] = new Array(n);
  const begin = new Map<number, Leg[]>(); // the legs that lead to each start
  let end = -1;
  const heap = new Heap();
  for (const s of typeof from === 'number' ? [{ point: from, legs: [] }] : from) {
    if (!s.legs.every((leg) => allowed(leg.edge, net, options, maxRank))) continue;
    const cost = s.legs.reduce((sum, leg) => sum + secondsFor(leg.edge, net, options.level), 0);
    const last = s.legs[s.legs.length - 1];
    const state = s.point * 2 + (last?.edge.kind === 'walk' && last.edge.metres >= 1 ? 1 : 0);
    if (cost >= best[state]) continue;
    best[state] = cost;
    begin.set(state, s.legs);
    heap.push(cost, state);
  }
  while (heap.size > 0) {
    const [cost, at] = heap.pop();
    if (cost > best[at]) continue;
    if (at >> 1 === to) {
      end = at;
      break;
    }
    for (const edge of net.edges[at >> 1]) {
      const onFoot = edge.kind === 'walk' && edge.metres >= 1;
      if (onFoot && at & 1) continue;
      if (!allowed(edge, net, options, maxRank)) continue;
      const next = cost + secondsFor(edge, net, options.level);
      const state = edge.to * 2 + (onFoot || (edge.kind === 'walk' && at & 1) ? 1 : 0);
      if (next < best[state]) {
        best[state] = next;
        via[state] = [at, edge];
        begin.delete(state);
        heap.push(next, state);
      }
    }
  }
  if (end < 0) return null;
  const legs: Leg[] = [];
  let at = end;
  while (!begin.has(at)) {
    const [before, edge] = via[at]!;
    legs.push({ a: net.points[before >> 1], b: net.points[edge.to], edge });
    at = before;
  }
  return describe(net, [...begin.get(at)!, ...legs.reverse()], options.level);
}

/** Joins the small pieces into the steps a skier would recognise. */
function describe(net: Network, legs: Leg[], level: Level): Route {
  const steps: Step[] = [];
  for (const { a, b, edge } of legs) {
    const seconds = secondsFor(edge, net, level);
    const run = edge.kind === 'run' ? net.data.runs[edge.index] : undefined;
    const lift = edge.kind === 'lift' ? net.data.lifts[edge.index] : undefined;
    const name = run ? (run.name ?? run.ref) : lift?.name;
    const last = steps[steps.length - 1];
    const same =
      last &&
      last.kind === edge.kind &&
      edge.kind !== 'lift' &&
      last.name === name &&
      last.difficulty === run?.difficulty;
    if (same) {
      last.metres += edge.metres;
      last.rise += edge.rise;
      last.seconds += seconds;
      last.path.push(b);
    } else {
      steps.push({
        kind: edge.kind,
        index: edge.index,
        name,
        difficulty: run?.difficulty,
        liftType: lift?.type,
        metres: edge.metres,
        rise: edge.rise,
        seconds,
        path: [a, b],
      });
    }
  }
  const tidy = tidyUp(steps);
  return {
    steps: tidy,
    seconds: tidy.reduce((sum, s) => sum + s.seconds, 0),
    metres: tidy.reduce((sum, s) => sum + s.metres, 0),
  };
}

const rankOfStep = (s: Step) => (s.kind === 'run' ? rankOf(s.difficulty) : 0);

/** Folds tiny links into their neighbours. A harder piece always stays visible. */
function tidyUp(steps: Step[]): Step[] {
  const out: Step[] = [];
  const append = (into: Step, s: Step) => {
    into.metres += s.metres;
    into.rise += s.rise;
    into.seconds += s.seconds;
    into.path.push(...s.path.slice(1));
  };
  for (const s of steps) {
    const last = out[out.length - 1];
    const tiny =
      (s.kind === 'walk' && s.metres < 15) || (s.kind === 'run' && !s.name && s.metres < SHORT);
    const sameRun =
      last && s.kind === 'run' && last.kind === 'run' && last.name === s.name && last.difficulty === s.difficulty;
    if (last && (sameRun || (tiny && last.kind !== 'lift' && rankOfStep(s) <= rankOfStep(last)))) append(last, s);
    else out.push({ ...s, path: [...s.path] });
  }
  // A tiny piece right after a lift belongs to what comes next.
  for (let i = out.length - 2; i >= 0; i--) {
    const s = out[i];
    const next = out[i + 1];
    const tiny = (s.kind === 'walk' && s.metres < 15) || (s.kind === 'run' && !s.name && s.metres < SHORT);
    if (!tiny || next.kind === 'lift' || rankOfStep(s) > rankOfStep(next)) continue;
    next.metres += s.metres;
    next.rise += s.rise;
    next.seconds += s.seconds;
    next.path = [...s.path, ...next.path.slice(1)];
    out.splice(i, 1);
  }
  return out;
}

class Heap {
  private keys: number[] = [];
  private values: number[] = [];
  get size() {
    return this.keys.length;
  }
  push(key: number, value: number) {
    let i = this.keys.length;
    this.keys.push(key);
    this.values.push(value);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.keys[up] <= this.keys[i]) break;
      this.swap(i, up);
      i = up;
    }
  }
  pop(): [number, number] {
    const top: [number, number] = [this.keys[0], this.values[0]];
    const key = this.keys.pop()!;
    const value = this.values.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = key;
      this.values[0] = value;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let small = i;
        if (l < this.keys.length && this.keys[l] < this.keys[small]) small = l;
        if (r < this.keys.length && this.keys[r] < this.keys[small]) small = r;
        if (small === i) break;
        this.swap(i, small);
        i = small;
      }
    }
    return top;
  }
  private swap(a: number, b: number) {
    [this.keys[a], this.keys[b]] = [this.keys[b], this.keys[a]];
    [this.values[a], this.values[b]] = [this.values[b], this.values[a]];
  }
}
