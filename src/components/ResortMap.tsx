import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  type CameraRef,
} from '@maplibre/maplibre-react-native';
import type { Feature, FeatureCollection } from 'geojson';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { BACKGROUND_ATTRIBUTION, resortBounds, resortMapStyle } from '../map/resortMapStyle';
import { getResortData } from '../services/resortData';
import type { Position } from '../services/location';
import { fonts, theme } from '../theme';
import type { GeoPoint, ResortSlug } from '../types';

// How far past the resort's edge the map can be moved, in degrees.
const PAN_MARGIN = 0.05;
const FOLLOW_ZOOM = 15;

const collection = (features: Feature[]): FeatureCollection => ({
  type: 'FeatureCollection',
  features,
});

/** Roughly a circle on the ground: how far off the position may be. */
function circle([lon, lat]: readonly [number, number], metres: number): Feature {
  const ring = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * 2 * Math.PI;
    return [
      lon + (Math.cos(a) * metres) / (111_195 * Math.cos((lat * Math.PI) / 180)),
      lat + (Math.sin(a) * metres) / 111_195,
    ];
  });
  return {
    type: 'Feature',
    properties: { kind: 'accuracy' },
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

interface ResortMapProps {
  slug: ResortSlug;
  position?: Position | null;
  /** Drawn on top of the runs. `done` is the part already behind the user. */
  route?: { path: GeoPoint[]; done: GeoPoint[] };
  /** Where to keep the map when there is no position, such as the current step. */
  focus?: GeoPoint;
  /** Keeps the map on the position. Changing `followKey` starts it again. */
  follow?: boolean;
  followKey?: number;
  onMovedByHand?: () => void;
}

/** The resort's runs and lifts, with the user's position and route on top. */
export function ResortMap({
  slug,
  position,
  focus,
  route,
  follow = false,
  followKey = 0,
  onMovedByHand,
}: ResortMapProps) {
  const camera = useRef<CameraRef>(null);
  const [loaded, setLoaded] = useState(false);
  const { style, bounds, maxBounds, attribution } = useMemo(() => {
    const data = getResortData(slug);
    const [w, s, e, n] = resortBounds(data);
    type Box = [number, number, number, number];
    return {
      style: resortMapStyle(data),
      bounds: [w, s, e, n] as Box,
      maxBounds: [w - PAN_MARGIN, s - PAN_MARGIN, e + PAN_MARGIN, n + PAN_MARGIN] as Box,
      attribution: data.attribution,
    };
  }, [slug]);

  const [lon, lat] = position?.at ?? focus ?? [];
  const started = useRef(-1);
  useEffect(() => {
    if (!follow || !loaded || lon === undefined || lat === undefined) return;
    const first = started.current !== followKey;
    started.current = followKey;
    camera.current?.easeTo({
      center: [lon, lat],
      duration: first ? 700 : 900,
      ...(first ? { zoom: FOLLOW_ZOOM } : null),
    });
  }, [follow, followKey, loaded, lon, lat]);

  const me = useMemo(
    () =>
      collection(
        position
          ? [
              circle(position.at, Math.min(position.accuracy, 2000)),
              {
                type: 'Feature',
                properties: { kind: 'me' },
                geometry: { type: 'Point', coordinates: [...position.at] },
              },
            ]
          : [],
      ),
    [position],
  );

  const way = useMemo(() => {
    const line = (kind: string, path: GeoPoint[]): Feature[] =>
      path.length < 2
        ? []
        : [
            {
              type: 'Feature',
              properties: { kind },
              geometry: { type: 'LineString', coordinates: path.map(([x, y]) => [x, y]) },
            },
          ];
    const end = route?.path[route.path.length - 1];
    return collection([
      ...line('done', route?.done ?? []),
      ...line('ahead', route?.path ?? []),
      ...(end
        ? [
            {
              type: 'Feature' as const,
              properties: { kind: 'end' },
              geometry: { type: 'Point' as const, coordinates: [end[0], end[1]] },
            },
          ]
        : []),
    ]);
  }, [route]);

  return (
    <View style={{ flex: 1 }}>
      <Map
        key={slug}
        mapStyle={style}
        logo={false}
        attribution={false}
        compassPosition={{ top: 12, right: 12 }}
        onDidFinishLoadingStyle={() => setLoaded(true)}
        onRegionWillChange={(e) => {
          if (e.nativeEvent.userInteraction) onMovedByHand?.();
        }}
      >
        <Camera
          ref={camera}
          initialViewState={{ bounds, padding: { top: 24, right: 24, bottom: 40, left: 24 } }}
          minZoom={9}
          maxZoom={18}
          maxBounds={maxBounds}
        />
        <GeoJSONSource id="way" data={way}>
          <Layer
            id="way-edge"
            type="line"
            filter={['==', ['get', 'kind'], 'ahead']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': theme.navy, 'line-width': 11 }}
          />
          <Layer
            id="way-done"
            type="line"
            filter={['==', ['get', 'kind'], 'done']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': theme.gray, 'line-width': 5, 'line-opacity': 0.7 }}
          />
          <Layer
            id="way-ahead"
            type="line"
            filter={['==', ['get', 'kind'], 'ahead']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': theme.cyan, 'line-width': 6 }}
          />
          <Layer
            id="way-end"
            type="circle"
            filter={['==', ['get', 'kind'], 'end']}
            paint={{
              'circle-radius': 9,
              'circle-color': theme.orange,
              'circle-stroke-color': theme.white,
              'circle-stroke-width': 3,
            }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="me" data={me}>
          <Layer
            id="me-accuracy"
            type="fill"
            filter={['==', ['get', 'kind'], 'accuracy']}
            paint={{ 'fill-color': theme.cyan, 'fill-opacity': 0.16 }}
          />
          <Layer
            id="me-dot"
            type="circle"
            filter={['==', ['get', 'kind'], 'me']}
            paint={{
              'circle-radius': 8,
              'circle-color': theme.blue,
              'circle-stroke-color': theme.white,
              'circle-stroke-width': 3,
            }}
          />
        </GeoJSONSource>
      </Map>
      {/* Required by the map data licences: keep this visible. */}
      <Pressable
        style={styles.credit}
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
      >
        <Text style={styles.creditText}>
          {attribution} · {BACKGROUND_ATTRIBUTION}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  credit: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,21,37,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  creditText: { fontSize: 9, color: theme.ice, textAlign: 'center', fontFamily: fonts.regular },
});
