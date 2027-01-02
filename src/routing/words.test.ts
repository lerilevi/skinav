import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import type { ResortData } from '../types.ts';
import { buildNetwork, findRoute } from './engine.ts';
import { placesOf } from './places.ts';
import { details, distance, duration, hardest, height, instruction, namesOf } from './words.ts';

test('numbers read well', () => {
  assert.equal(distance(3, true), '10 m');
  assert.equal(distance(847, true), '850 m');
  assert.equal(distance(996, true), '1.0 km');
  assert.equal(distance(3240, true), '3.2 km');
  assert.equal(distance(100, false), '350 ft');
  assert.equal(distance(3218.7, false), '2.0 mi');
  assert.equal(height(2450, true), '2,450 m');
  assert.equal(duration(5), '1 min');
  assert.equal(duration(725), '12 min');
  assert.equal(duration(3600), '1 h');
  assert.equal(duration(3900), '1 h 5 min');
});

test('every step of 1,000 routes has a clear instruction', () => {
  const data = JSON.parse(
    readFileSync(new URL('../data/osm/les-3-vallees.json', import.meta.url), 'utf8'),
  ) as ResortData;
  const net = buildNetwork(data);
  const places = placesOf(net);
  const seen = new Set<string>();
  for (let n = 0; n < 1000; n++) {
    const from = places[(n * 37) % places.length];
    const to = places[(n * 101 + 13) % places.length];
    const route = findRoute(net, from.point, to.point, { level: 'expert' });
    if (!route) continue;
    hardest(route);
    assert.equal(new Set(namesOf(route)).size, namesOf(route).length);
    route.steps.forEach((s, i) => {
      for (const text of [instruction(route, i, to), details(s, true), details(s, false)]) {
        assert.doesNotMatch(text, /undefined|NaN|null|Infinity|_/, text);
        seen.add(text);
      }
    });
  }
  assert.ok([...seen].some((t) => t.startsWith('Turn left onto')));
  assert.ok([...seen].some((t) => t.startsWith('Turn right onto')));
});
