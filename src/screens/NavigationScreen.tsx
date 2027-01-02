import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GradientButton } from '../components/GradientButton';
import { ResortMap } from '../components/ResortMap';
import { RunDot } from '../components/RunDot';
import { Screen } from '../components/Screen';
import { isOutside } from '../map/resortMapStyle';
import type { RootStackParamList } from '../navigation/types';
import { findRoute, startsFrom, type Route } from '../routing/engine';
import { advance, progressAt, trackOf, type Progress, type Track } from '../routing/progress';
import { details, distance, duration, instruction } from '../routing/words';
import { getResortData } from '../services/resortData';
import { useApp } from '../state/AppContext';
import { useLocation } from '../state/LocationContext';
import { useRouting } from '../state/useRouting';
import { fonts, theme } from '../theme';
import type { GeoPoint } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Navigation'>;

const STALE = 20_000; // milliseconds without a position before it says so
const TRY_AGAIN = 10_000; // milliseconds between two searches for a new route

interface Trip {
  track: Track;
  progress: Progress;
}

const begin = (route: Route, fromHere: boolean, time: number): Trip => {
  const track = trackOf(route);
  return { track, progress: progressAt(track, 0, fromHere ? 'on' : 'joining', time) };
};

// SCREEN 7 — Navigation. Follows the GPS along the route, plans a new one after
// a wrong turn, and can be stepped through by hand when there is no GPS.
export function NavigationScreen({ navigation, route: { params } }: Props) {
  const { to, fromHere } = params;
  useKeepAwake();
  const { resort, skiLevel, prefs } = useApp();
  const routing = useRouting(resort?.slug);
  const location = useLocation();
  // At home you can still look through a route: then GPS has nothing to say.
  const outside =
    location.position != null &&
    resort?.slug != null &&
    isOutside(getResortData(resort.slug), location.position.at);
  const position = outside ? null : location.position;

  const [trip, setTrip] = useState<Trip>(() => begin(params.route, fromHere, Date.now()));
  const [rerouted, setRerouted] = useState(false);
  const [lost, setLost] = useState(false); // off the route and no new one found
  const [follow, setFollow] = useState(true);
  const [followKey, setFollowKey] = useState(0);
  const [now, setNow] = useState(Date.now());
  const lastTry = useRef(0);
  const lastFix = useRef(0);

  // One step further for every new GPS position.
  useEffect(() => {
    if (!position || !routing || position.time <= lastFix.current) return;
    lastFix.current = position.time;
    const progress = advance(trip.track, trip.progress, position);
    if (progress.state !== 'off') {
      setLost(false);
      setTrip({ track: trip.track, progress });
      return;
    }
    if (position.time - lastTry.current < TRY_AGAIN) {
      setTrip({ track: trip.track, progress });
      return;
    }
    lastTry.current = position.time;
    const starts = startsFrom(routing.net, position);
    const route =
      starts.length > 0 ? findRoute(routing.net, starts, to.point, { level: skiLevel }) : null;
    setLost(!route);
    setRerouted(!!route);
    setTrip(route ? begin(route, true, position.time) : { track: trip.track, progress });
  }, [position, routing, skiLevel, to, trip]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!rerouted) return;
    const timer = setTimeout(() => setRerouted(false), 12_000);
    return () => clearTimeout(timer);
  }, [rerouted]);

  const { track, progress } = trip;
  const { steps } = track.route;
  const step = steps[progress.step];
  const arrived = progress.state === 'arrived';
  const last = progress.step === steps.length - 1;
  const live = location.permission === 'granted' && position != null && now - position.time < STALE;

  const drawn = useMemo(() => splitAt(track, progress.along), [track, progress.along]);

  // By hand: to the start of the next step, or to the end.
  const next = () => {
    const along = track.ends[progress.step];
    const time = position?.time ?? Date.now();
    setTrip({ track, progress: progressAt(track, along, last ? 'arrived' : 'on', time) });
  };

  const end = () => navigation.popTo('Main', { screen: 'Map' });

  let note: string | null = null;
  let bad = true;
  if (arrived) note = null;
  else if (lost) note = 'You left the route and SnoWeGo found no new one from here';
  else if (!live)
    note =
      outside
        ? `You are outside ${resort?.name}. Tap Next Step to look through the route.`
        : location.permission === 'granted'
          ? 'No GPS right now. Tap Next Step as you go.'
          : 'Location is off. Tap Next Step as you go.';
  else if (rerouted) {
    note = track.route.harderThanLevel
      ? 'New route from here. It has a run above your level!'
      : 'New route from here';
    bad = !!track.route.harderThanLevel;
  } else if (progress.state === 'joining')
    note = Number.isFinite(progress.away) && progress.away > 0
      ? `You are ${distance(progress.away, prefs.metric)} from the start of this route`
      : 'Go to the start of this route';

  const main = arrived ? 'You have arrived' : instruction(track.route, progress.step, to);
  const ahead = distance(progress.stepLeft, prefs.metric);
  const sub = arrived
    ? to.name
    : last
      ? `${ahead} to ${to.name}`
      : `In ${ahead}: ${instruction(track.route, progress.step + 1, to)}`;

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable onPress={end} accessibilityRole="button" style={styles.topBtn}>
          <Text style={styles.topText}>← End</Text>
        </Pressable>
        <Text style={styles.count}>
          Step {progress.step + 1}/{steps.length}
        </Text>
        <Pressable
          onPress={() => navigation.navigate('Emergency')}
          accessibilityRole="button"
          style={[styles.topBtn, { backgroundColor: theme.red }]}
        >
          <Text style={styles.topText}>🆘 SOS</Text>
        </Pressable>
      </View>

      <View style={styles.map}>
        {resort?.slug ? (
          <ResortMap
            slug={resort.slug}
            position={position}
            focus={drawn.path[0]}
            route={drawn}
            follow={follow}
            followKey={followKey}
            onMovedByHand={() => setFollow(false)}
          />
        ) : null}
        {!follow ? (
          <Pressable
            onPress={() => {
              setFollow(true);
              setFollowKey((k) => k + 1);
            }}
            accessibilityRole="button"
            accessibilityLabel="Show where I am"
            style={styles.recenter}
          >
            <Text style={{ fontSize: 22 }}>📍</Text>
          </Pressable>
        ) : null}
      </View>

      {note ? (
        <Text style={[styles.note, bad ? styles.noteBad : styles.noteGood]}>{note}</Text>
      ) : null}

      <View
        style={styles.card}
        accessible
        accessibilityLabel={`${main}. ${sub}`}
        accessibilityLiveRegion="polite"
      >
        <View style={styles.cardIcon}>
          {arrived ? (
            <Text style={{ fontSize: 28 }}>🏁</Text>
          ) : step.kind === 'run' ? (
            <RunDot difficulty={step.difficulty} size={28} />
          ) : (
            <Text style={{ fontSize: 28 }}>{step.kind === 'lift' ? '🚡' : '🚶'}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.main}>{main}</Text>
          <Text style={styles.sub}>{sub}</Text>
        </View>
      </View>

      {arrived ? (
        <View style={{ flex: 1 }} />
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.list}>
          <Text style={styles.left}>
            {duration(progress.secondsLeft)} · {distance(progress.metresLeft, prefs.metric)} to go
          </Text>
          {steps.slice(progress.step + 1).map((s, i) => (
            <View key={progress.step + 1 + i} style={styles.row}>
              <View style={styles.rowIcon}>
                {s.kind === 'run' ? (
                  <RunDot difficulty={s.difficulty} size={14} />
                ) : (
                  <Text style={{ fontSize: 15 }}>{s.kind === 'lift' ? '🚡' : '🚶'}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowMain}>
                  {instruction(track.route, progress.step + 1 + i, to)}
                </Text>
                <Text style={styles.rowSub}>{details(s, prefs.metric)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.bar}>
        <GradientButton
          label={arrived ? 'Done' : last ? '🏁 I’ve arrived' : 'Next Step →'}
          colors={arrived || last ? ['#00895C', '#00A870'] : undefined}
          onPress={arrived ? end : next}
        />
      </View>
    </Screen>
  );
}

/** The route in two parts: behind the user and still ahead. */
function splitAt(track: Track, along: number): { done: GeoPoint[]; path: GeoPoint[] } {
  const i = track.along.findIndex((m) => m > along);
  if (i <= 0) return { done: [], path: track.path };
  const [a, b] = [track.path[i - 1], track.path[i]];
  const t = (along - track.along[i - 1]) / (track.along[i] - track.along[i - 1]);
  const here = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as GeoPoint;
  return { done: [...track.path.slice(0, i), here], path: [here, ...track.path.slice(i)] };
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  topText: { fontSize: 14, fontFamily: fonts.extrabold, color: theme.white },
  count: { fontSize: 14, fontFamily: fonts.bold, color: theme.ice },
  map: { height: '40%' },
  recenter: {
    position: 'absolute',
    right: 12,
    bottom: 32,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.navyLight,
    borderWidth: 2,
    borderColor: theme.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontSize: 14,
    fontFamily: fonts.bold,
    textAlign: 'center',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  noteBad: { backgroundColor: theme.orange, color: theme.navy },
  noteGood: { backgroundColor: theme.green, color: theme.navy },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 20,
    backgroundColor: theme.navyLight,
    borderWidth: 2,
    borderColor: 'rgba(0,212,255,0.35)',
  },
  cardIcon: { width: 40, alignItems: 'center' },
  main: { fontSize: 21, lineHeight: 26, fontFamily: fonts.extrabold, color: theme.white },
  sub: { fontSize: 15, lineHeight: 21, fontFamily: fonts.semibold, color: theme.ice, marginTop: 3 },
  list: { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  left: { fontSize: 14, fontFamily: fonts.bold, color: theme.cyan, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowIcon: { width: 24, alignItems: 'center' },
  rowMain: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
  rowSub: { fontSize: 12, fontFamily: fonts.regular, color: theme.gray },
  bar: { paddingHorizontal: 16, paddingVertical: 10 },
});
