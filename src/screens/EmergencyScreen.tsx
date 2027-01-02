import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { explainLocationOff } from '../components/locationOff';
import type { RootStackParamList } from '../navigation/types';
import type { Position } from '../services/location';
import { useLocation } from '../state/LocationContext';
import { fonts, theme } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// SCREEN 8 — Emergency. The call button opens the phone dialer via a tel: link
// (the user still taps to dial — no auto-call); the share button opens the OS
// share sheet. Only a real GPS position is ever shown or sent here, always with
// how exact and how old it is: a wrong one could send rescuers to the wrong place.

const ROUGH = 100; // metres
const OLD = 60_000; // milliseconds

const coordinates = ({ at: [lon, lat] }: Position) => `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
const clock = (time: number) => {
  const d = new Date(time);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function helpMessage(p: Position | null): string {
  const call = '🆘 I need help. Please call me now.';
  if (!p) return call;
  const spot = coordinates(p);
  return `${call}\nMy GPS position at ${clock(p.time)}: ${spot} (accurate to ${Math.round(p.accuracy)} m)\nhttps://maps.google.com/?q=${spot.replace(' ', '')}`;
}

export function EmergencyScreen() {
  const navigation = useNavigation<Nav>();
  const { permission, position, problem, turnOn } = useLocation();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  const old = position != null && now - position.time > OLD;

  const showLocation = async () => {
    if ((await turnOn()) !== 'granted') explainLocationOff();
  };

  // Open the dialer for a number. tel: links don't auto-dial — they just prefill
  // the dialer — but we guard for devices/simulators with no phone app.
  const callNumber = async (label: string, number: string) => {
    const url = `tel:${number}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Can’t place the call', `This device can’t dial ${label} (${number}).`);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Can’t place the call', `Something went wrong dialing ${label} (${number}).`);
    }
  };

  const shareHelpMessage = async () => {
    try {
      await Share.share({ message: helpMessage(position) });
    } catch {
      // User dismissed the share sheet or it failed — nothing to do.
    }
  };

  return (
    <LinearGradient colors={['#1a0000', theme.navy]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {/* Red header */}
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>🆘 EMERGENCY</Text>
            <Text style={styles.headerSub}>Emergency Services</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Location */}
          <View style={styles.locationCard}>
            <Text style={styles.locationLabel}>YOUR LOCATION</Text>
            {position ? (
              <>
                <Text style={styles.coordinates} selectable>
                  {coordinates(position)}
                </Text>
                <Text style={[styles.locationSub, old || position.accuracy > ROUGH ? styles.warn : null]}>
                  Accurate to {Math.round(position.accuracy)} m
                  {old ? ` · from ${clock(position.time)}, not now` : ' · now'}
                </Text>
              </>
            ) : permission === 'granted' ? (
              <Text style={styles.locationMain}>
                {problem ? 'No GPS signal' : 'Looking for your position…'}
              </Text>
            ) : (
              <Pressable onPress={showLocation} accessibilityRole="button" style={styles.showBtn}>
                <Text style={styles.locationMain}>📍 Show my location</Text>
              </Pressable>
            )}
            <Text style={styles.locationSub}>
              Also tell rescuers the resort, the piste name and the number on the nearest piste
              marker.
            </Text>
          </View>

          {/* Actions */}
          <View style={{ gap: 12 }}>
            <Pressable style={styles.callPrimary} onPress={() => callNumber('Emergency', '112')}>
              <Text style={styles.callPrimaryText}>📞 Call Emergency — 112</Text>
            </Pressable>
            <Pressable style={styles.shareBtn} onPress={shareHelpMessage}>
              <Text style={styles.shareText}>📤 Send Help Message to Contact</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: theme.red,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 10,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: { color: 'white', fontSize: 18 },
  headerTitle: { fontSize: 20, fontFamily: fonts.black, color: 'white', letterSpacing: 1 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontFamily: fonts.regular },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20 },
  locationCard: {
    backgroundColor: 'rgba(255,59,92,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,59,92,0.3)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  locationLabel: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: theme.red,
    letterSpacing: 2,
    marginBottom: 8,
  },
  locationMain: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
  coordinates: { fontSize: 24, fontFamily: fonts.black, color: theme.white },
  warn: { color: theme.orange },
  showBtn: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  locationSub: { fontSize: 13, color: theme.gray, marginTop: 4, lineHeight: 19, fontFamily: fonts.regular },
  callPrimary: {
    backgroundColor: theme.red,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  callPrimaryText: { color: 'white', fontSize: 16, fontFamily: fonts.black },
  shareBtn: {
    backgroundColor: 'rgba(59,158,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(59,158,255,0.3)',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  shareText: { color: theme.white, fontSize: 15, fontFamily: fonts.bold },
});
