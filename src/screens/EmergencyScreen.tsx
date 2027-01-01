import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, theme } from '../theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// SCREEN 8 — Emergency. The call button opens the phone dialer via a tel: link
// (the user still taps to dial — no auto-call); the share button opens the OS
// share sheet. Never show or send a position here until it comes from real GPS:
// a wrong location could send rescuers to the wrong place.
export function EmergencyScreen() {
  const navigation = useNavigation<Nav>();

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
      await Share.share({ message: '🆘 I need help. Please call me now.' });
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
            <Text style={styles.locationMain}>SnoWeGo can’t show your location yet</Text>
            <Text style={styles.locationSub}>
              Tell rescuers the resort, the piste name and the number on the nearest piste marker.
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
