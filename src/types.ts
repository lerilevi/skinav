import type { SkiLevel } from './theme';

export type SkiType = 'skier' | 'snowboarder';

export interface Prefs {
  metric: boolean;
  voice: boolean;
  shareLocation: boolean;
  notifications: boolean;
}

export interface StartPoint {
  name: string;
  location: string;
  altitude?: string;
  icon?: string;
  current?: boolean;
}

// Shape aligned with what a real alerts API would return (per planning notes).
export type AlertCategory = 'lift' | 'piste' | 'weather' | 'community';
export type AlertSeverity = 'urgent' | 'warning' | 'info' | 'good';
export type AlertSource = 'official' | 'community';

export interface Alert {
  id: number;
  category: AlertCategory;
  severity: AlertSeverity;
  icon: string;
  title: string;
  desc: string;
  location: string;
  time: string;
  source: AlertSource;
  reportCount?: number;
  actions?: string[];
}

export interface Resort {
  id: number;
  name: string;
  country: string;
  runs: number;
  lifts: number;
  difficulty: string;
  downloaded: boolean;
  /** Set when the app has this resort's map data (see services/resortData.ts). */
  slug?: ResortSlug;
}

export type ResortSlug = 'les-3-vallees';

// ── Resort map data ──────────────────────────────────────────────────────
// The shape written by scripts/pull-resort.mjs from OpenSkiData.

/** [longitude, latitude, elevation in metres] — GeoJSON / MapLibre order. */
export type GeoPoint = [number, number, number];

// European colours: novice = green, easy = blue, intermediate = red,
// advanced = black. Freeride is ungroomed and may be unpatrolled.
export type RunDifficulty =
  | 'novice'
  | 'easy'
  | 'intermediate'
  | 'advanced'
  | 'expert'
  | 'extreme'
  | 'freeride';

interface RunBase {
  /** OpenStreetMap IDs. Not unique: a run is split where another one overlaps it. */
  osm: string[];
  name?: string;
  ref?: string;
  /** Missing when nobody has mapped it: treat as unknown, never as easy. */
  difficulty?: RunDifficulty;
  grooming?: string;
  /** A link between runs or lifts rather than a ski run. */
  connection?: true;
}

/** Drawn in the direction of travel (downhill). */
export interface RunLine extends RunBase {
  kind: 'line';
  twoWay: boolean;
  path: GeoPoint[];
}

/** A wide slope drawn as a polygon: outer ring first, then holes. */
export interface RunArea extends RunBase {
  kind: 'area';
  rings: GeoPoint[][];
}

export interface LiftStation {
  name?: string;
  position?: 'bottom' | 'mid' | 'top';
  board?: boolean;
  alight?: boolean;
  at: GeoPoint;
}

export interface Lift {
  osm: string[];
  name?: string;
  type: string;
  /** Can you ride it down too? Missing when not mapped. */
  twoWay?: boolean;
  durationSec?: number;
  capacityPerHour?: number;
  /** Drawn in the direction of travel. */
  path: GeoPoint[];
  stations: LiftStation[];
}

export interface ResortData {
  slug: ResortSlug;
  name: string;
  osm: string;
  pulledAt: string;
  /** Legally required: must be visible wherever the map is shown. */
  attribution: string;
  runs: (RunLine | RunArea)[];
  lifts: Lift[];
}

// Season stats shown on the Account screen. Real accounts start at zero; these
// grow as runs are recorded (future sprint). No longer hardcoded demo numbers.
export interface Stats {
  days: number;
  runs: number;
  km: number;
  vertM: number;
}

// A locally-stored account. Passwords are never stored in plaintext — only a
// salted SHA-256 digest (see services/accounts.ts). `id` is a stable key so the
// display email can be edited without breaking the storage record.
export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: number;
  username: string;
  skiType: SkiType;
  skiLevel: SkiLevel;
  prefs: Prefs;
  stats: Stats;
  resortId: number | null;
  alertsRead: boolean;
}

// The subset of the account exposed to the UI as "the signed-in user".
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
}

// Re-export for convenience so screens can import everything from one place.
export type { SkiLevel };
