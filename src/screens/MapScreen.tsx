import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '../components/EmptyState';
import { explainLocationOff } from '../components/locationOff';
import { ResortMap } from '../components/ResortMap';
import { Screen } from '../components/Screen';
import { resortBounds } from '../map/resortMapStyle';
import type { RootStackParamList } from '../navigation/types';
import { getResortData } from '../services/resortData';
import type { Position } from '../services/location';
import { useApp } from '../state/AppContext';
import { useLocation } from '../state/LocationContext';
import { fonts, theme } from '../theme';
import type { ResortSlug } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const ROUGH = 100; // metres: worse than this is worth a warning

function isOutside(slug: ResortSlug, { at: [lon, lat] }: Position) {
  const [w, s, e, n] = resortBounds(getResortData(slug));
  return lon < w - 0.02 || lon > e + 0.02 || lat < s - 0.02 || lat > n + 0.02;
}

/** The map with a button that shows where you are. */
function LiveMap({ slug, name }: { slug: ResortSlug; name: string }) {
  const { permission, position, problem, turnOn } = useLocation();
  const [follow, setFollow] = useState(false);
  const [followKey, setFollowKey] = useState(0);

  const showMe = async () => {
    if ((await turnOn()) !== 'granted') {
      explainLocationOff();
      return;
    }
    setFollow(true);
    setFollowKey((k) => k + 1);
  };

  const outside = position ? isOutside(slug, position) : false;
  let note: string | null = null;
  if (permission === 'granted') {
    if (!position) note = problem ? 'No GPS signal' : 'Looking for your position…';
    else if (outside) note = `You are outside ${name}`;
    else if (position.accuracy > ROUGH)
      note = `Position is only accurate to ${Math.round(position.accuracy)} m`;
  }

  return (
    <View style={{ flex: 1 }}>
      <ResortMap
        slug={slug}
        position={position}
        follow={follow && !outside}
        followKey={followKey}
        onMovedByHand={() => setFollow(false)}
      />
      {note ? (
        <View style={styles.note} pointerEvents="none">
          <Text style={styles.noteText}>{note}</Text>
        </View>
      ) : null}
      <Pressable
        onPress={showMe}
        accessibilityRole="button"
        accessibilityLabel="Show where I am"
        style={[styles.meBtn, follow && position && !outside ? styles.meBtnOn : null]}
      >
        <Text style={{ fontSize: 22 }}>📍</Text>
      </Pressable>
    </View>
  );
}

// SCREEN 4 — Map. Real runs, lifts and GPS for resorts that have map data.
export function MapScreen() {
  const navigation = useNavigation<Nav>();
  const { resort } = useApp();

  return (
    <Screen edges={['top']}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.resort}>{resort?.name}</Text>
          {resort?.slug ? (
            <Text style={styles.notice}>Some runs or lifts may be closed</Text>
          ) : null}
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => navigation.navigate('Alerts')}
            accessibilityLabel="Alerts"
            style={styles.bellBtn}
          >
            <Text style={{ fontSize: 15 }}>🔔</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Emergency')} style={styles.sosBtn}>
            <Text style={styles.sosText}>🆘 SOS</Text>
          </Pressable>
        </View>
      </View>

      {resort?.slug ? (
        <LiveMap slug={resort.slug} name={resort.name} />
      ) : (
        <EmptyState icon="🗺️" title="No map here yet">
          SnoWeGo only has a map for Les 3 Vallées so far. You can change your resort in Profile.
        </EmptyState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resort: { fontSize: 13, fontFamily: fonts.extrabold, color: theme.white, letterSpacing: 0.3 },
  notice: { fontSize: 11, color: theme.yellow, marginTop: 1, fontFamily: fonts.semibold },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  bellBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(59,158,255,0.25)',
    borderRadius: 12,
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosBtn: {
    backgroundColor: theme.red,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sosText: { color: 'white', fontSize: 12, fontFamily: fonts.black, letterSpacing: 0.5 },
  note: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(7,21,37,0.88)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  noteText: { fontSize: 12, color: theme.white, fontFamily: fonts.semibold },
  meBtn: {
    position: 'absolute',
    right: 14,
    bottom: 40,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.navyLight,
    borderWidth: 2,
    borderColor: 'rgba(59,158,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meBtnOn: { borderColor: theme.cyan },
});
