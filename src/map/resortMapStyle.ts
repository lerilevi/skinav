import type { MapProps } from '@maplibre/maplibre-react-native';
import type { Feature, FeatureCollection } from 'geojson';

import { theme } from '../theme';
import type { GeoPoint, ResortData, RunArea, RunLine } from '../types';

// The whole map as one MapLibre style: background, mountain relief, then the
// resort's runs and lifts. Runs and lifts are embedded, so they still draw with
// no signal; only the background and the text labels come from the internet.

type MapStyle = Exclude<MapProps['mapStyle'], string>;
type Layer = MapStyle['layers'][number];
export type Bounds = [west: number, south: number, east: number, north: number];

/** Must stay visible on the map. ResortData.attribution covers the ski data. */
export const BACKGROUND_ATTRIBUTION = 'OpenFreeMap © OpenMapTiles';

const FONT = ['Noto Sans Regular'];
const FONT_BOLD = ['Noto Sans Bold'];

// Run colours as signed on the mountain. Black needs a light edge to show up
// on the dark map; an unmapped difficulty is grey, never a guess.
export const RUN_COLOR = {
  novice: '#00C853',
  easy: theme.blueLight,
  intermediate: theme.red,
  advanced: '#0B0B0B',
  expert: '#0B0B0B',
  extreme: '#0B0B0B',
  freeride: theme.orange,
} as const;
export const UNKNOWN_COLOR = theme.gray;
const LIFT_COLOR = theme.yellow;

const runColor = (r: RunLine | RunArea) =>
  r.difficulty ? RUN_COLOR[r.difficulty] : UNKNOWN_COLOR;
const isBlack = (r: RunLine | RunArea) =>
  r.difficulty === 'advanced' || r.difficulty === 'expert' || r.difficulty === 'extreme';

const flat = (path: GeoPoint[]) => path.map(([lon, lat]) => [lon, lat]);

const collection = (features: Feature[]): FeatureCollection => ({
  type: 'FeatureCollection',
  features,
});

function runFeatures(data: ResortData): Feature[] {
  return data.runs.map((r) => ({
    type: 'Feature',
    properties: {
      kind: r.kind,
      name: r.name ?? r.ref ?? '',
      color: runColor(r),
      edge: isBlack(r) ? theme.white : theme.navy,
      label: isBlack(r) ? theme.white : runColor(r),
      freeride: r.difficulty === 'freeride',
      twoWay: r.kind === 'line' && r.twoWay,
    },
    geometry:
      r.kind === 'line'
        ? { type: 'LineString', coordinates: flat(r.path) }
        : { type: 'Polygon', coordinates: r.rings.map(flat) },
  }));
}

function liftFeatures(data: ResortData): Feature[] {
  return data.lifts.flatMap((l): Feature[] => [
    {
      type: 'Feature',
      properties: { kind: 'lift', name: l.name ?? '' },
      geometry: { type: 'LineString', coordinates: flat(l.path) },
    },
    ...[l.path[0], l.path[l.path.length - 1]].map(
      ([lon, lat]): Feature => ({
        type: 'Feature',
        properties: { kind: 'station' },
        geometry: { type: 'Point', coordinates: [lon, lat] },
      }),
    ),
  ]);
}

export function resortBounds(data: ResortData): Bounds {
  const b: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
  const lines = data.runs.flatMap((r) => (r.kind === 'line' ? [r.path] : r.rings));
  for (const [lon, lat] of [...lines, ...data.lifts.map((l) => l.path)].flat()) {
    b[0] = Math.min(b[0], lon);
    b[1] = Math.min(b[1], lat);
    b[2] = Math.max(b[2], lon);
    b[3] = Math.max(b[3], lat);
  }
  return b;
}

/** Is this spot clearly not in the resort? */
export function isOutside(data: ResortData, [lon, lat]: readonly [number, number]): boolean {
  const [w, s, e, n] = resortBounds(data);
  return lon < w - 0.02 || lon > e + 0.02 || lat < s - 0.02 || lat > n + 0.02;
}

// Line width in points that grows as you zoom in.
const width = (far: number, near: number) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], 10, far, 16, near] as unknown as number;

const labelPaint = { 'text-halo-color': theme.navy, 'text-halo-width': 1.6 };

const backgroundLayers: Layer[] = [
  { id: 'background', type: 'background', paint: { 'background-color': '#16304B' } },
  {
    id: 'glacier',
    type: 'fill',
    source: 'base',
    'source-layer': 'landcover',
    filter: ['==', ['get', 'class'], 'ice'],
    paint: { 'fill-color': '#2C5275', 'fill-opacity': 0.7 },
  },
  {
    id: 'forest',
    type: 'fill',
    source: 'base',
    'source-layer': 'landcover',
    filter: ['==', ['get', 'class'], 'wood'],
    paint: { 'fill-color': '#0F2E38', 'fill-opacity': 0.75 },
  },
  {
    id: 'relief',
    type: 'hillshade',
    source: 'terrain',
    paint: {
      'hillshade-exaggeration': 0.55,
      'hillshade-shadow-color': '#030B14',
      'hillshade-highlight-color': '#7FA9CC',
      'hillshade-accent-color': '#0A1B2C',
    },
  },
  {
    id: 'water',
    type: 'fill',
    source: 'base',
    'source-layer': 'water',
    paint: { 'fill-color': '#0A4A78' },
  },
  {
    id: 'roads',
    type: 'line',
    source: 'base',
    'source-layer': 'transportation',
    minzoom: 11,
    filter: [
      'match',
      ['get', 'class'],
      ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'],
      true,
      false,
    ],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#5B7B99', 'line-opacity': 0.55, 'line-width': width(0.6, 5) },
  },
  {
    id: 'buildings',
    type: 'fill',
    source: 'base',
    'source-layer': 'building',
    minzoom: 13,
    paint: { 'fill-color': '#4A6884', 'fill-opacity': 0.8 },
  },
];

const RUN_LINE: Layer & { type: 'line' } = {
  id: 'runs',
  type: 'line',
  source: 'runs',
  filter: ['all', ['==', ['get', 'kind'], 'line'], ['!', ['get', 'freeride']]],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': ['get', 'color'], 'line-width': width(1.6, 7) },
};

const resortLayers: Layer[] = [
  {
    id: 'run-areas',
    type: 'fill',
    source: 'runs',
    filter: ['==', ['get', 'kind'], 'area'],
    paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.22 },
  },
  {
    id: 'run-edges',
    type: 'line',
    source: 'runs',
    filter: ['==', ['get', 'kind'], 'line'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'edge'], 'line-width': width(2.6, 10) },
  },
  RUN_LINE,
  {
    // Dashed: ungroomed, and may not be patrolled.
    ...RUN_LINE,
    id: 'runs-freeride',
    filter: ['all', ['==', ['get', 'kind'], 'line'], ['get', 'freeride']],
    layout: { 'line-join': 'round' },
    paint: { ...RUN_LINE.paint, 'line-dasharray': [2, 1.5] },
  },
  {
    id: 'lifts',
    type: 'line',
    source: 'lifts',
    filter: ['==', ['get', 'kind'], 'lift'],
    paint: { 'line-color': LIFT_COLOR, 'line-width': width(0.9, 3), 'line-dasharray': [4, 2] },
  },
  {
    id: 'lift-stations',
    type: 'circle',
    source: 'lifts',
    minzoom: 12,
    filter: ['==', ['get', 'kind'], 'station'],
    paint: {
      'circle-radius': width(1.5, 6),
      'circle-color': LIFT_COLOR,
      'circle-stroke-color': theme.navy,
      'circle-stroke-width': 1.5,
    },
  },
];

const PLACE_NAMES: Layer & { type: 'symbol' } = {
  id: 'villages',
  type: 'symbol',
  source: 'base',
  'source-layer': 'place',
  filter: ['match', ['get', 'class'], ['city', 'town', 'village'], true, false],
  layout: {
    'text-field': ['get', 'name'],
    'text-font': FONT_BOLD,
    'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 15, 16],
  },
  paint: { ...labelPaint, 'text-color': theme.white },
};

const labelLayers: Layer[] = [
  {
    // Which way the run goes. Lines are drawn in the direction of travel.
    id: 'run-direction',
    type: 'symbol',
    source: 'runs',
    minzoom: 14,
    filter: ['all', ['==', ['get', 'kind'], 'line'], ['!', ['get', 'twoWay']]],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 70,
      'text-field': '›',
      'text-font': FONT_BOLD,
      'text-size': 20,
      'text-keep-upright': false,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: { 'text-color': theme.white },
  },
  {
    id: 'run-names',
    type: 'symbol',
    source: 'runs',
    minzoom: 13,
    filter: ['all', ['==', ['get', 'kind'], 'line'], ['!=', ['get', 'name'], '']],
    layout: {
      'symbol-placement': 'line',
      'symbol-spacing': 300,
      'text-field': ['get', 'name'],
      'text-font': FONT_BOLD,
      'text-size': 12,
      'text-offset': [0, 1],
    },
    paint: { ...labelPaint, 'text-color': ['get', 'label'] },
  },
  {
    id: 'lift-names',
    type: 'symbol',
    source: 'lifts',
    minzoom: 12.5,
    filter: ['all', ['==', ['get', 'kind'], 'lift'], ['!=', ['get', 'name'], '']],
    layout: {
      'symbol-placement': 'line-center',
      'text-field': ['get', 'name'],
      'text-font': FONT_BOLD,
      'text-size': 12,
      'text-offset': [0, -1],
    },
    paint: { ...labelPaint, 'text-color': LIFT_COLOR },
  },
  {
    id: 'peaks',
    type: 'symbol',
    source: 'base',
    'source-layer': 'mountain_peak',
    minzoom: 12,
    filter: ['has', 'name'],
    layout: {
      'text-field': [
        'case',
        ['has', 'ele'],
        ['concat', '▲ ', ['get', 'name'], '\n', ['to-string', ['get', 'ele']], ' m'],
        ['concat', '▲ ', ['get', 'name']],
      ],
      'text-font': FONT,
      'text-size': 11,
    },
    paint: { ...labelPaint, 'text-color': theme.ice },
  },
  {
    ...PLACE_NAMES,
    id: 'hamlets',
    minzoom: 12.5,
    filter: ['match', ['get', 'class'], ['hamlet', 'suburb'], true, false],
  },
  PLACE_NAMES,
];

export function resortMapStyle(data: ResortData): MapStyle {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      base: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      terrain: {
        type: 'raster-dem',
        tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
        encoding: 'terrarium',
        tileSize: 512,
        maxzoom: 14,
      },
      runs: { type: 'geojson', data: collection(runFeatures(data)) },
      lifts: { type: 'geojson', data: collection(liftFeatures(data)) },
    },
    layers: [...backgroundLayers, ...resortLayers, ...labelLayers],
  };
}
