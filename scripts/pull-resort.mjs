// Pulls a resort's runs and lifts from OpenSkiData (https://openskidata.org):
// OpenStreetMap ski data, cleaned up, with elevation on every point.
//
//   npm run pull-resort                 all resorts below
//   npm run pull-resort les-3-vallees   one resort
//
// Writes src/data/osm/<slug>.json (the map) and src/data/osm/summary.json (the
// numbers on the resort list). Never edit those files by hand: fix mistakes in
// OpenStreetMap and pull again.
//
// Terms: at most one automated download per day (enforced by the cache below);
// data is ODbL, and ATTRIBUTION must be visible wherever the app shows it.

import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CACHE = path.join(ROOT, '.cache', 'openskidata');
const OUT = path.join(ROOT, 'src', 'data', 'osm');
const BASE = 'https://tiles.openskimap.org';
const ATTRIBUTION =
  'Data from OpenSkiData / OpenSkiMap.org, © OpenStreetMap contributors (ODbL), © Mapterhorn';
const DAY = 24 * 60 * 60 * 1000;

// `osm` is the resort's site=piste relation. OpenSkiData's own IDs change daily,
// so resorts, runs and lifts are all identified by their OpenStreetMap IDs.
const RESORTS = [
  { slug: 'les-3-vallees', name: 'Les 3 Vallées', country: '🇫🇷 France', osm: 'relation/3545276' },
];

async function download(file) {
  const target = path.join(CACHE, file);
  const age = await stat(target).then((s) => Date.now() - s.mtimeMs, () => Infinity);
  if (age < DAY) {
    console.log(`  ${file}: using the copy from ${Math.round(age / 3600000)} h ago`);
    return target;
  }
  console.log(`  ${file}: downloading…`);
  const res = await fetch(`${BASE}/${file}`);
  if (!res.ok || !res.body) throw new Error(`${file}: HTTP ${res.status}`);
  await mkdir(path.dirname(target), { recursive: true });
  // Rename only when complete, so an interrupted download is never reused.
  await pipeline(Readable.fromWeb(res.body), createWriteStream(`${target}.part`));
  await rename(`${target}.part`, target);
  return target;
}

// The files hold one feature per line. Reading line by line keeps memory low
// (runs.geojson is almost 1 GB unpacked).
async function* features(file, mustContain) {
  for await (const line of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    if (!line.startsWith('{"geometry"') || !mustContain.some((s) => line.includes(s))) continue;
    yield JSON.parse(line.replace(/,\s*$/, ''));
  }
}

const osmIds = (p) => p.sources.filter((s) => s.type === 'openstreetmap').map((s) => s.id);
const inArea = (p, areaId) => p.skiAreas.some((a) => a.properties.id === areaId);

// [lon, lat, metres]. 6 decimals is about 0.1 m; points shared by two runs
// round the same way, so junctions stay exact for the routing engine.
const point = ([lon, lat, ele]) => [+lon.toFixed(6), +lat.toFixed(6), Math.round(ele * 10) / 10];

const drop = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));

function toRun({ geometry, properties: p }) {
  if (p.status !== 'operating') return null;
  if (!p.uses.includes('downhill') && !p.uses.includes('connection')) return null;
  const common = drop({
    osm: osmIds(p),
    name: p.name,
    ref: p.ref,
    difficulty: p.difficulty,
    grooming: p.grooming,
    connection: p.uses.includes('downhill') ? null : true,
  });
  if (geometry.type === 'LineString') {
    // Lines are drawn in the direction of travel. Unmarked runs are one-way.
    return { kind: 'line', twoWay: p.oneway === false, ...common, path: geometry.coordinates.map(point) };
  }
  if (geometry.type === 'Polygon') {
    return { kind: 'area', ...common, rings: geometry.coordinates.map((r) => r.map(point)) };
  }
  throw new Error(`Unexpected run geometry ${geometry.type}`);
}

function toLift({ geometry, properties: p }) {
  if (p.status !== 'operating' || p.access === 'private') return null;
  if (geometry.type !== 'LineString') throw new Error(`Unexpected lift geometry ${geometry.type}`);
  return drop({
    osm: osmIds(p),
    name: p.name,
    type: p.liftType,
    twoWay: p.oneway === false ? true : p.oneway === true ? false : null, // absent = not mapped
    durationSec: p.duration,
    capacityPerHour: p.capacity,
    path: geometry.coordinates.map(point),
    stations: p.stations.map((s) =>
      drop({
        name: s.properties.name,
        position: s.properties.position,
        board: s.properties.entry,
        alight: s.properties.exit,
        at: point(s.geometry.coordinates),
      }),
    ),
  });
}

function km(line) {
  let m = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const x = (((b[0] - a[0]) * Math.PI) / 180) * Math.cos((a[1] * Math.PI) / 180);
    m += 6371000 * Math.hypot(x, ((b[1] - a[1]) * Math.PI) / 180);
  }
  return m / 1000;
}

// Stop before replacing good data with a broken or half-empty download.
function check(data, previous) {
  const problems = [];
  const lines = data.runs.filter((r) => r.kind === 'line');
  if (!lines.length) problems.push('no runs');
  if (!data.lifts.length) problems.push('no lifts');
  const points = [
    ...data.runs.flatMap((r) => (r.kind === 'line' ? r.path : r.rings.flat())),
    ...data.lifts.flatMap((l) => [...l.path, ...l.stations.map((s) => s.at)]),
  ];
  const bad = points.filter((p) => p.length !== 3 || p.some((n) => !Number.isFinite(n))).length;
  if (bad) problems.push(`${bad} points without a valid position or elevation`);
  if ([...data.runs, ...data.lifts].some((f) => !f.osm.length)) problems.push('missing OSM IDs');
  for (const key of ['runs', 'lifts']) {
    if (previous && data[key].length < previous[key].length * 0.8) {
      problems.push(`${key} dropped from ${previous[key].length} to ${data[key].length}`);
    }
  }
  if (problems.length) throw new Error(`${data.slug}: ${problems.join('; ')}. Nothing was written.`);
}

const readJSON = (file) => readFile(file, 'utf8').then(JSON.parse, (e) => {
  if (e.code === 'ENOENT') return null;
  throw e;
});

// One feature per line: small, and git diffs show which runs changed.
function serialize({ runs, lifts, ...head }) {
  const list = (items) => `[\n${items.map((i) => JSON.stringify(i)).join(',\n')}\n]`;
  return `${JSON.stringify(head, null, 2).slice(0, -2)},\n"runs": ${list(runs)},\n"lifts": ${list(lifts)}\n}\n`;
}

async function main() {
  const only = process.argv[2];
  const wanted = RESORTS.filter((r) => !only || r.slug === only);
  if (!wanted.length) throw new Error(`Unknown resort "${only}". Known: ${RESORTS.map((r) => r.slug)}`);

  console.log('OpenSkiData');
  const areasFile = await download('geojson/ski_areas.geojson');
  const liftsFile = await download('geojson/lifts.geojson');
  const runsFile = await download('geojson/runs.geojson');
  const pulledAt = (await stat(runsFile)).mtime.toISOString().slice(0, 10);

  const found = new Map();
  for await (const { properties: p } of features(areasFile, wanted.map((r) => `"${r.osm}"`))) {
    const resort = wanted.find((r) => osmIds(p).includes(r.osm));
    if (resort) found.set(resort.slug, { ...resort, areaId: p.id, runs: [], lifts: [] });
  }
  for (const r of wanted) if (!found.has(r.slug)) throw new Error(`${r.slug}: ${r.osm} not found`);

  const resorts = [...found.values()];
  const areaIds = resorts.map((r) => r.areaId);
  for (const [file, key, convert] of [[liftsFile, 'lifts', toLift], [runsFile, 'runs', toRun]]) {
    for await (const f of features(file, areaIds)) {
      const item = convert(f);
      if (item) for (const r of resorts) if (inArea(f.properties, r.areaId)) r[key].push(item);
    }
  }

  await mkdir(OUT, { recursive: true });
  const summaryFile = path.join(OUT, 'summary.json');
  const summary = (await readJSON(summaryFile)) ?? {};
  for (const { areaId, ...r } of resorts) {
    const byId = (a, b) => (a.osm[0] < b.osm[0] ? -1 : a.osm[0] > b.osm[0] ? 1 : 0);
    r.runs.sort(byId);
    r.lifts.sort(byId);
    const { slug, name, country, osm, runs, lifts } = r;
    const data = { slug, name, osm, pulledAt, attribution: ATTRIBUTION, runs, lifts };
    const file = path.join(OUT, `${slug}.json`);
    check(data, await readJSON(file));
    await writeFile(file, serialize(data));

    const lines = runs.filter((x) => x.kind === 'line' && !x.connection);
    const runKm = Math.round(lines.reduce((sum, x) => sum + km(x.path), 0));
    summary[slug] = { name, country, runKm, lifts: lifts.length, pulledAt };
    console.log(`${name}: ${runKm} km of runs, ${lines.length} run lines, ${lifts.length} lifts`);
  }
  await writeFile(summaryFile, `${JSON.stringify(summary, null, 2)}\n`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
