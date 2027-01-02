import type { RunDifficulty } from '../types';
import type { Route, Step } from './engine.ts';
import type { Place } from './places.ts';
import { turnBetween } from './progress.ts';

// ── A route in words ─────────────────────────────────────────────────────
// Pure text, tested in words.test.ts.

/** As signed on European pistes. */
export const COLOR_NAME: Record<RunDifficulty, string> = {
  novice: 'green',
  easy: 'blue',
  intermediate: 'red',
  advanced: 'black',
  expert: 'black',
  extreme: 'black',
  freeride: 'off-piste',
};

const LIFT_NAME: Record<string, string> = {
  magic_carpet: 'magic carpet',
  funicular: 'funicular',
  drag_lift: 'drag lift',
  platter: 'drag lift',
  't-bar': 'drag lift',
  'j-bar': 'drag lift',
  rope_tow: 'rope tow',
  gondola: 'gondola',
  mixed_lift: 'lift',
  chair_lift: 'chairlift',
  cable_car: 'cable car',
};
export const liftName = (type?: string) => (type && LIFT_NAME[type]) || 'lift';

export function distance(metres: number, metric: boolean): string {
  if (metric) {
    if (metres < 995) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
    return `${(metres / 1000).toFixed(1)} km`;
  }
  const feet = metres * 3.28084;
  if (feet < 1000) return `${Math.max(50, Math.round(feet / 50) * 50)} ft`;
  return `${(metres / 1609.34).toFixed(1)} mi`;
}

export function height(metres: number, metric: boolean): string {
  return metric
    ? `${Math.round(metres).toLocaleString('en-US')} m`
    : `${Math.round(metres * 3.28084).toLocaleString('en-US')} ft`;
}

export function duration(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${Math.floor(minutes / 60)} h`;
}

const runLabel = (s: Step) =>
  s.name ?? (s.difficulty ? `the ${COLOR_NAME[s.difficulty]} run` : 'the piste');
const liftLabel = (s: Step) => s.name ?? `the ${liftName(s.liftType)}`;

/** "Take Saulire 1", "Turn left onto Biche", "Follow the blue run". */
export function instruction(route: Route, i: number, to?: Place): string {
  const s = route.steps[i];
  if (s.kind === 'lift') return `Take ${liftLabel(s)}`;
  if (s.kind === 'run') {
    const turn = i > 0 ? turnBetween(route.steps[i - 1], s) : null;
    return turn ? `Turn ${turn} onto ${runLabel(s)}` : `Follow ${runLabel(s)}`;
  }
  const next = route.steps[i + 1];
  if (!next) return to ? `Go to ${to.name}` : 'Go to your destination';
  return `Go to ${next.kind === 'lift' ? liftLabel(next) : runLabel(next)}`;
}

/** "Blue run · 1.2 km · 240 m down". */
export function details(s: Step, metric: boolean): string {
  const parts: string[] = [];
  if (s.kind === 'lift') {
    const type = liftName(s.liftType);
    parts.push(type[0].toUpperCase() + type.slice(1), `about ${duration(s.seconds)}`);
    return parts.join(' · ');
  }
  if (s.kind === 'run') {
    const color = s.difficulty ? COLOR_NAME[s.difficulty] : null;
    parts.push(color ? `${color[0].toUpperCase()}${color.slice(1)} run` : 'Difficulty not known');
  } else {
    parts.push('On foot or skating');
  }
  parts.push(distance(s.metres, metric));
  if (Math.abs(s.rise) >= 10)
    parts.push(`${height(Math.round(Math.abs(s.rise) / 10) * 10, metric)} ${s.rise < 0 ? 'down' : 'up'}`);
  return parts.join(' · ');
}

const ORDER: (RunDifficulty | undefined)[] = [
  'novice',
  'easy',
  'intermediate',
  undefined,
  'advanced',
  'expert',
  'extreme',
  'freeride',
];

/** Hardest run of a route. Null when there is no run in it. */
export function hardest(route: Route): RunDifficulty | 'unknown' | null {
  const runs = route.steps.filter((s) => s.kind === 'run');
  if (runs.length === 0) return null;
  const worst = runs.reduce((a, b) =>
    ORDER.indexOf(b.difficulty) > ORDER.indexOf(a.difficulty) ? b : a,
  );
  return worst.difficulty ?? 'unknown';
}

/** Names on the way, each one once. */
export function namesOf(route: Route): string[] {
  return [...new Set(route.steps.flatMap((s) => (s.name ? [s.name] : [])))];
}
