import type { GeoPoint } from '../types';
import { angleBetween, bearing, metresBetween, nearestOn, type Route, type Step } from './engine.ts';

// ── Following a route ────────────────────────────────────────────────────
// Works out how far along the route someone is from one GPS position after
// another. Pure code, tested on simulated trips (see progress.test.ts).
//
// GPS is often 5–20 m wrong and a slope can be 80 m wide, so one strange
// position never counts: only several in a row mean "you left the route".

export interface Fix {
  at: readonly [number, number];
  /** Metres. */
  accuracy: number;
  /** Milliseconds. */
  time: number;
  /** Direction of travel in degrees from north, and metres per second. */
  heading?: number | null;
  speed?: number | null;
}

/** A route as one long line that remembers which step each piece belongs to. */
export interface Track {
  route: Route;
  path: GeoPoint[];
  /** Metres from the start to each point of the path. */
  along: number[];
  /** Step of the piece that starts at each point. */
  step: number[];
  /** Metres from the start to the end of each step. */
  ends: number[];
  total: number;
}

export interface Progress {
  /** joining: not at the start yet. off: left the route, needs a new one. */
  state: 'joining' | 'on' | 'off' | 'arrived';
  along: number;
  step: number;
  /** Metres to the end of this step. */
  stepLeft: number;
  metresLeft: number;
  secondsLeft: number;
  /** Metres between the position and the route. */
  away: number;
  time: number;
  /** When the positions started to be off the route, and how many there were. */
  strayingSince?: number;
  strays: number;
  /** Goes up with each position that fits better elsewhere on the route. */
  doubts: number;
}

const WEAK = 100; // metres: a position worse than this says nothing useful
const WIDE = 60; // metres: half of a wide slope, plus some GPS error
const TOP_SPEED = 30; // metres per second
const NEXT = 15; // metres before its end a step is done
const SETTING_OFF = 150; // metres of the route that count as its start
const JUMP = 0.03; // metres of distance that one metre along the route is worth
const WRONG_WAY = 40; // metres: how much worse a place is when moving against the route
const CLEARLY = 12; // metres: this much closer is a better place on the route
const SURE_AFTER = 8_000; // milliseconds off the route before it counts

export function trackOf(route: Route): Track {
  const track: Track = { route, path: [], along: [], step: [], ends: [], total: 0 };
  route.steps.forEach((s, i) => {
    s.path.forEach((p, k) => {
      if (k === 0 && track.path.length > 0) {
        track.step[track.step.length - 1] = i;
        return;
      }
      const last = track.path[track.path.length - 1];
      if (last) track.total += metresBetween(last, p);
      track.path.push(p);
      track.along.push(track.total);
      track.step.push(i);
    });
    track.ends.push(track.total);
  });
  return track;
}

/** Where someone is who has not moved yet, or who moves without GPS. */
export function progressAt(track: Track, along: number, state: Progress['state'] = 'on', time = 0): Progress {
  const last = track.ends.length - 1;
  let step = track.ends.findIndex((end) => end - NEXT > along);
  if (step < 0) step = last;
  const from = step > 0 ? track.ends[step - 1] : 0;
  const length = track.ends[step] - from;
  const stepLeft = Math.max(0, track.ends[step] - along);
  const part = length > 0 ? Math.min(1, stepLeft / length) : 0;
  const { steps } = track.route;
  const secondsLeft =
    steps[step].seconds * part + steps.slice(step + 1).reduce((sum, s) => sum + s.seconds, 0);
  return {
    state,
    along,
    step,
    stepLeft,
    metresLeft: Math.max(0, track.total - along),
    secondsLeft,
    away: 0,
    time,
    strays: 0,
    doubts: 0,
  };
}

/** The next progress after one more GPS position. */
export function advance(track: Track, before: Progress, fix: Fix): Progress {
  if (before.state === 'arrived') return before;
  if (!(fix.accuracy >= 0) || fix.accuracy > WEAK) return before;
  const p: GeoPoint = [fix.at[0], fix.at[1], 0];
  // A route can pass its own start again later, so someone who sets off is
  // looked for near the start first, and only then on the rest of the route.
  if (before.state === 'joining') {
    const strays = before.strays + 1;
    let first = match(track, p, fix, 0, 0, SETTING_OFF);
    if (!first.fits && strays >= 3) first = match(track, p, fix, 0, 0, Infinity);
    return first.fits
      ? moveTo(track, before, first, p, fix)
      : { ...before, away: first.metres, time: fix.time, strays };
  }

  // How far someone can have come since the last position. This keeps the
  // progress from jumping ahead where a route passes the same place twice.
  const elapsed = Math.max(0, fix.time - before.time) / 1000;
  const reach = 80 + fix.accuracy + elapsed * TOP_SPEED;
  // After a while without GPS: where they should be by now.
  const around = alongAfter(track, before, Math.min(elapsed, 600));
  // A step that is done stays done: near a lift station the runs and the lift
  // are so close together that GPS alone would jump back and forth.
  const stepStart = before.step > 0 ? track.ends[before.step - 1] - NEXT : 0;
  const lowest = Math.max(stepStart, before.along - 80 - fix.accuracy);
  const near = match(track, p, fix, around, lowest, before.along + reach);

  // Somewhere else on the route may fit better: an earlier position was wrong,
  // or the skier is back on another part of it. Believe that after a while.
  const anywhere = match(track, p, fix, around, 0, Infinity);
  if (near.fits) {
    const doubts = anywhere.fits && anywhere.score + CLEARLY < near.score ? before.doubts + 1 : Math.max(0, before.doubts - 1);
    if (doubts >= 4) return moveTo(track, before, anywhere, p, fix);
    return { ...moveTo(track, before, near, p, fix), doubts };
  }
  const strayingSince = before.strayingSince ?? fix.time;
  const strays = before.strays + 1;
  if (strays >= 3 && anywhere.fits) return moveTo(track, before, anywhere, p, fix);
  const sure = strays >= 3 && fix.time - strayingSince >= SURE_AFTER;
  return { ...before, away: near.metres, strayingSince, strays, state: sure ? 'off' : before.state };
}

/** How far along the route someone is after this many seconds more. */
function alongAfter(track: Track, from: Progress, seconds: number): number {
  let along = from.along;
  for (let i = from.step; i < track.ends.length; i++) {
    const step = track.route.steps[i];
    const pace = step.metres / Math.max(1, step.seconds);
    const left = Math.max(0, track.ends[i] - along);
    if (left >= pace * seconds) return along + pace * seconds;
    seconds -= left / pace;
    along = track.ends[i];
  }
  return along;
}

interface Match {
  score: number;
  metres: number;
  along: number;
  /** Close enough to be on the route there. */
  fits: boolean;
}

/** Best spot on the route between two distances from the start. */
function match(track: Track, p: GeoPoint, fix: Fix, around: number, lowest: number, highest: number): Match {
  let best = { score: Infinity, metres: Infinity, along: around };
  const moving = fix.speed != null && fix.speed > 1.5 && fix.heading != null && fix.heading >= 0;
  const heading = moving ? fix.heading! : null;
  for (let i = 0; i + 1 < track.path.length; i++) {
    if (track.along[i + 1] < lowest) continue;
    if (track.along[i] > highest) break;
    // Too far north or south to be better: saves most of the work.
    const north = Math.abs(p[1] - track.path[i][1]) * 111_195 - (track.along[i + 1] - track.along[i]);
    if (north > best.score + 1) continue;
    const hit = nearestOn(p, [track.path[i], track.path[i + 1]]);
    const along = track.along[i] + metresBetween(track.path[i], hit.at);
    if (along < lowest || along > highest) continue;
    // Lifts often run right beside a slope. Moving the other way rules one out.
    const wrongWay =
      heading !== null && hit.metres < best.score && angleBetween(heading, bearing(track.path[i], track.path[i + 1])) > 110;
    const score = hit.metres + Math.abs(along - around) * JUMP + (wrongWay ? WRONG_WAY : 0);
    if (score < best.score) best = { score, metres: hit.metres, along };
  }
  const kind = track.route.steps[progressAt(track, best.along).step].kind;
  const width = Math.max(WIDE, fix.accuracy * 1.5) + (kind === 'lift' ? 30 : 0);
  return { ...best, fits: best.metres <= width };
}

function moveTo(track: Track, before: Progress, to: Match, p: GeoPoint, fix: Fix): Progress {
  // Standing still, GPS wobbles back and forth: small steps back are ignored.
  const along = to.along < before.along && before.along - to.along < 30 ? before.along : to.along;
  const now = progressAt(track, along, 'on', fix.time);
  const nearlyThere =
    now.metresLeft < 120 || now.step === track.ends.length - 1 || (now.metresLeft < 400 && (fix.speed ?? 9) < 1);
  const there =
    nearlyThere && metresBetween(p, track.path[track.path.length - 1]) <= Math.max(30, fix.accuracy);
  return { ...now, away: to.metres, state: there ? 'arrived' : 'on' };
}

// ── Left or right ────────────────────────────────────────────────────────

const LOOK = 40; // metres before and after the junction

/** Which way to turn from one run onto the next. Null when it isn't clear. */
export function turnBetween(a: Step, b: Step): 'left' | 'right' | null {
  if (a.kind !== 'run' || b.kind !== 'run') return null;
  const into = bearing(pointAt([...a.path].reverse(), LOOK), a.path[a.path.length - 1]);
  const out = bearing(b.path[0], pointAt(b.path, LOOK));
  const angle = angleBetween(into, out);
  if (!Number.isFinite(angle) || angle < 35 || angle > 150) return null;
  return (out - into + 360) % 360 < 180 ? 'right' : 'left';
}

function pointAt(path: GeoPoint[], metres: number): GeoPoint {
  let gone = 0;
  for (let i = 1; i < path.length; i++) {
    gone += metresBetween(path[i - 1], path[i]);
    if (gone >= metres) return path[i];
  }
  return path[path.length - 1];
}
