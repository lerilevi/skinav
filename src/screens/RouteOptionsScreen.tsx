import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GradientButton } from '../components/GradientButton';
import { Header } from '../components/Header';
import { aboveLevelText, LevelWarningModal } from '../components/LevelWarningModal';
import { explainLocationOff } from '../components/locationOff';
import { placeDetails, PlaceList } from '../components/PlaceList';
import { RunDot } from '../components/RunDot';
import { Screen } from '../components/Screen';
import type { RootStackParamList } from '../navigation/types';
import { findEasiest, findRoute, metresBetween, startsFrom, type Route } from '../routing/engine';
import type { Place } from '../routing/places';
import { details, distance, duration, hardest, instruction, namesOf } from '../routing/words';
import type { Position } from '../services/location';
import { useApp } from '../state/AppContext';
import { useLocation } from '../state/LocationContext';
import { useRouting } from '../state/useRouting';
import { fonts, theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RouteOptions'>;

const GOOD_ENOUGH = 100; // metres: a worse position can't be used as a start
const MOVED = 100; // metres: plan again after moving this far

interface Option {
  id: 'fastest' | 'easiest';
  label: string;
  icon: string;
  route: Route;
}

type Plan = { options: Option[]; problem?: 'far' | 'none' | 'there' };

const signature = (r: Route) => r.steps.map((s) => `${s.kind}${s.index}`).join();

// SCREEN 6 — Route options: from where, which way, and every step of it.
export function RouteOptionsScreen({ navigation, route: { params } }: Props) {
  const { to } = params;
  const { resort, skiLevel, prefs, recentPlaces } = useApp();
  const routing = useRouting(resort?.slug);
  const { permission, position, problem: noSignal, turnOn } = useLocation();
  const [from, setFrom] = useState<Place | 'here'>('here');
  const [here, setHere] = useState<Position | null>(null);
  const [selected, setSelected] = useState<Option['id']>('fastest');
  const [picking, setPicking] = useState(false);
  const [warning, setWarning] = useState(false);

  // Plan from the newest good position, but not again for every step.
  useEffect(() => {
    if (!position || position.accuracy > GOOD_ENOUGH) return;
    setHere((old) =>
      old && metresBetween([...old.at, 0], [...position.at, 0]) < MOVED ? old : position,
    );
  }, [position]);

  const plan = useMemo<Plan | null>(() => {
    if (!routing || (from === 'here' && !here)) return null;
    const { net } = routing;
    const start = from === 'here' ? startsFrom(net, here!) : from.point;
    if (typeof start !== 'number' && start.length === 0) return { options: [], problem: 'far' };
    const fastest = findRoute(net, start, to.point, { level: skiLevel });
    if (!fastest) return { options: [], problem: 'none' };
    if (fastest.metres < 30) return { options: [], problem: 'there' };
    const options: Option[] = [{ id: 'fastest', label: 'Fastest', icon: '⚡', route: fastest }];
    const easiest = fastest.harderThanLevel
      ? null
      : findEasiest(net, start, to.point, { level: skiLevel });
    if (easiest && signature(easiest) !== signature(fastest))
      options.push({ id: 'easiest', label: 'Easiest', icon: '🟢', route: easiest });
    return { options };
  }, [routing, from, here, to, skiLevel]);

  const option = plan?.options.find((o) => o.id === selected) ?? plan?.options[0];

  const start = () => {
    setWarning(false);
    if (option) navigation.navigate('Navigation', { route: option.route, to, fromHere: from === 'here' });
  };

  const locate = async () => {
    if ((await turnOn()) !== 'granted') explainLocationOff();
  };

  return (
    <Screen>
      <Header eyebrow="Plan route" title={to.name} onBack={() => navigation.goBack()} borderless />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.ends}>
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={`From ${from === 'here' ? 'your location' : from.name}, change`}
            style={styles.end}
          >
            <Text style={styles.endIcon}>{from === 'here' ? '📍' : '🚩'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.endLabel}>FROM</Text>
              <Text style={styles.endName}>{from === 'here' ? 'Your location' : from.name}</Text>
            </View>
            <Text style={styles.change}>CHANGE</Text>
          </Pressable>
          <View style={[styles.end, styles.endBorder]}>
            <Text style={styles.endIcon}>🏁</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.endLabel}>TO</Text>
              <Text style={styles.endName}>{to.name}</Text>
              <Text style={styles.endDetails}>{placeDetails(to)}</Text>
            </View>
          </View>
        </View>

        {from === 'here' && !here ? (
          permission === 'granted' ? (
            <Notice
              title={noSignal ? 'No GPS signal' : 'Looking for your position…'}
              text="Go outside if you can, or choose a start point."
            />
          ) : (
            <>
              <Notice
                title="Where are you starting?"
                text="Use your location, or choose a lift or run to start from."
              />
              <GradientButton label="📍 Use my location" onPress={locate} />
            </>
          )
        ) : !plan ? (
          <Notice title="Preparing routes…" text="This takes a moment the first time." />
        ) : plan.problem === 'far' ? (
          <Notice
            title="You’re too far away"
            text={`No run or lift of ${resort?.name} is near you. Choose a start point to plan a route.`}
          />
        ) : plan.problem === 'there' ? (
          <Notice title="You’re already there" text={`${to.name} is right here.`} />
        ) : plan.problem === 'none' ? (
          <Notice
            title="No route found"
            text="SnoWeGo doesn’t know a way there over the runs and lifts."
          />
        ) : null}

        {option?.route.harderThanLevel ? (
          <View style={styles.above}>
            <Text style={styles.aboveTitle}>⚠️ Above your level</Text>
            <Text style={styles.aboveText}>
              {aboveLevelText(option.route.harderThanLevel, skiLevel)}
            </Text>
          </View>
        ) : null}

        {plan?.options.map((o) => {
          const on = o === option;
          const lifts = o.route.steps.filter((s) => s.kind === 'lift').length;
          const worst = hardest(o.route);
          return (
            <Pressable
              key={o.id}
              onPress={() => setSelected(o.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${o.label}, ${duration(o.route.seconds)}`}
              style={[styles.option, on && styles.optionOn]}
            >
              <View style={styles.optionTop}>
                <Text style={{ fontSize: 20 }}>{o.icon}</Text>
                <Text style={styles.optionName}>{o.label}</Text>
                {worst ? (
                  <RunDot difficulty={worst === 'unknown' ? undefined : worst} size={14} />
                ) : null}
              </View>
              <View style={styles.numbers}>
                <Figure value={duration(o.route.seconds)} label="TIME" />
                <Figure value={distance(o.route.metres, prefs.metric)} label="DISTANCE" />
                <Figure value={String(lifts)} label={lifts === 1 ? 'LIFT' : 'LIFTS'} />
              </View>
              <Text style={styles.names} numberOfLines={2}>
                {namesOf(o.route).join(' · ')}
              </Text>
            </Pressable>
          );
        })}

        {option ? (
          <View style={styles.steps}>
            <Text style={styles.stepsTitle}>STEP BY STEP</Text>
            {option.route.steps.map((s, i) => (
              <View key={i} style={styles.step}>
                <View style={styles.stepDot}>
                  {s.kind === 'run' ? (
                    <RunDot difficulty={s.difficulty} size={14} />
                  ) : (
                    <Text style={{ fontSize: 15 }}>{s.kind === 'lift' ? '🚡' : '🚶'}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepMain}>{instruction(option.route, i, to)}</Text>
                  <Text style={styles.stepSub}>{details(s, prefs.metric)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
        {option ? (
          <Text style={styles.caution}>
            SnoWeGo doesn’t know which lifts and runs are open. Times are estimates. Always follow
            the signs on the mountain.
          </Text>
        ) : null}
      </ScrollView>

      {option ? (
        <View style={styles.bar}>
          <GradientButton
            label="Start Navigation ▶"
            colors={option.route.harderThanLevel ? [theme.orange, '#C96A00'] : undefined}
            onPress={() => (option.route.harderThanLevel ? setWarning(true) : start())}
          />
        </View>
      ) : null}

      {option?.route.harderThanLevel ? (
        <LevelWarningModal
          visible={warning}
          difficulty={option.route.harderThanLevel}
          level={skiLevel}
          onCancel={() => setWarning(false)}
          onContinue={start}
        />
      ) : null}

      <Modal
        visible={picking}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setPicking(false)}
      >
        <SafeAreaProvider>
          <Screen>
            <Header title="Start from" onBack={() => setPicking(false)} borderless />
            <Pressable
              onPress={() => {
                setFrom('here');
                setPicking(false);
              }}
              accessibilityRole="button"
              style={styles.hereRow}
            >
              <Text style={styles.hereText}>📍 Your location</Text>
            </Pressable>
            {routing ? (
              <PlaceList
                places={routing.places}
                recent={recentPlaces}
                onPick={(p) => {
                  setFrom(p);
                  setPicking(false);
                }}
              />
            ) : null}
          </Screen>
        </SafeAreaProvider>
      </Modal>
    </Screen>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Text style={styles.figure}>{value}</Text>
      <Text style={styles.figureLabel}>{label}</Text>
    </View>
  );
}

const card = {
  backgroundColor: 'rgba(255,255,255,0.04)',
  borderWidth: 1,
  borderColor: 'rgba(59,158,255,0.12)',
  borderRadius: 16,
} as const;

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  ends: card,
  end: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  endBorder: { borderTopWidth: 1, borderTopColor: 'rgba(59,158,255,0.12)' },
  endIcon: { fontSize: 18 },
  endLabel: { fontSize: 10, fontFamily: fonts.bold, color: theme.gray, letterSpacing: 1.5 },
  endName: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
  endDetails: { fontSize: 12, fontFamily: fonts.regular, color: theme.gray },
  change: { fontSize: 11, fontFamily: fonts.extrabold, color: theme.cyan, letterSpacing: 1 },
  notice: { ...card, padding: 16 },
  noticeTitle: { fontSize: 16, fontFamily: fonts.extrabold, color: theme.white },
  noticeText: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: fonts.regular,
    color: theme.ice,
    marginTop: 4,
  },
  above: {
    backgroundColor: 'rgba(255,140,0,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,140,0,0.4)',
    borderRadius: 14,
    padding: 14,
  },
  aboveTitle: { fontSize: 14, fontFamily: fonts.extrabold, color: theme.orange },
  aboveText: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: fonts.regular,
    color: theme.ice,
    marginTop: 4,
  },
  option: { ...card, borderWidth: 2, padding: 14, gap: 10 },
  optionOn: { borderColor: theme.cyan, backgroundColor: 'rgba(30,111,217,0.15)' },
  optionTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  optionName: { fontSize: 16, fontFamily: fonts.extrabold, color: theme.white },
  numbers: { flexDirection: 'row', gap: 28 },
  figure: { fontSize: 19, fontFamily: fonts.black, color: theme.white },
  figureLabel: { fontSize: 10, fontFamily: fonts.bold, color: theme.gray, letterSpacing: 1 },
  names: { fontSize: 12, lineHeight: 17, fontFamily: fonts.semibold, color: theme.gray },
  steps: { ...card, padding: 14, gap: 14 },
  stepsTitle: { fontSize: 11, fontFamily: fonts.bold, color: theme.gray, letterSpacing: 2 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  stepDot: { width: 24, alignItems: 'center' },
  stepMain: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
  stepSub: { fontSize: 12, fontFamily: fonts.regular, color: theme.gray, marginTop: 1 },
  caution: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fonts.regular,
    color: theme.gray,
    textAlign: 'center',
  },
  bar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(59,158,255,0.1)',
  },
  hereRow: { ...card, marginHorizontal: 20, marginBottom: 12, padding: 16 },
  hereText: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
});
