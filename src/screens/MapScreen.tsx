import { Camera, Map } from '@maplibre/maplibre-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { BACKGROUND_ATTRIBUTION, resortBounds, resortMapStyle } from '../map/resortMapStyle';
import { getResortData } from '../services/resortData';
import { useApp } from '../state/AppContext';
import { fonts, theme } from '../theme';
import { unreadCount } from '../data/alerts';
import type { RootStackParamList } from '../navigation/types';
import type { ResortSlug } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// How far past the resort's edge the map can be moved, in degrees.
const PAN_MARGIN = 0.05;

function ResortMap({ slug }: { slug: ResortSlug }) {
  const { style, bounds, maxBounds, attribution } = useMemo(() => {
    const data = getResortData(slug);
    const [w, s, e, n] = resortBounds(data);
    return {
      style: resortMapStyle(data),
      bounds: [w, s, e, n] as [number, number, number, number],
      maxBounds: [w - PAN_MARGIN, s - PAN_MARGIN, e + PAN_MARGIN, n + PAN_MARGIN] as [
        number,
        number,
        number,
        number,
      ],
      attribution: data.attribution,
    };
  }, [slug]);

  return (
    <View style={{ flex: 1 }}>
      <Map
        key={slug}
        mapStyle={style}
        logo={false}
        attribution={false}
        compassPosition={{ top: 12, right: 12 }}
      >
        <Camera
          initialViewState={{ bounds, padding: { top: 24, right: 24, bottom: 40, left: 24 } }}
          minZoom={9}
          maxZoom={18}
          maxBounds={maxBounds}
        />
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

// SCREEN 4 — Map. Real runs and lifts for resorts that have map data. GPS and
// routing come next.
export function MapScreen() {
  const navigation = useNavigation<Nav>();
  const { alertsRead, resort } = useApp();
  const count = unreadCount(alertsRead);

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
          <Pressable onPress={() => navigation.navigate('Alerts')} style={styles.bellBtn}>
            <Text style={{ fontSize: 15 }}>🔔</Text>
            {count > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{count}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Emergency')} style={styles.sosBtn}>
            <Text style={styles.sosText}>🆘 SOS</Text>
          </Pressable>
        </View>
      </View>

      {resort?.slug ? (
        <ResortMap slug={resort.slug} />
      ) : (
        <View style={styles.body}>
          <Text style={{ fontSize: 56, marginBottom: 16 }}>🗺️</Text>
          <Text style={styles.title}>No map here yet</Text>
          <Text style={styles.desc}>
            SnoWeGo only has a map for Les 3 Vallées so far. You can change your resort in Profile.
          </Text>
        </View>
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
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: theme.red,
    borderRadius: 8,
    minWidth: 16,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1.5,
    borderColor: theme.navyMid,
    alignItems: 'center',
  },
  badgeText: { color: 'white', fontSize: 9, fontFamily: fonts.black },
  sosBtn: {
    backgroundColor: theme.red,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sosText: { color: 'white', fontSize: 12, fontFamily: fonts.black, letterSpacing: 0.5 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: { fontSize: 22, fontFamily: fonts.extrabold, color: theme.white, marginBottom: 8 },
  desc: {
    fontSize: 14,
    color: theme.gray,
    textAlign: 'center',
    lineHeight: 21,
    fontFamily: fonts.regular,
  },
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
