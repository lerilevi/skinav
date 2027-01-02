import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';

import { EmptyState } from '../components/EmptyState';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// SCREEN 7 — Alerts. There is no live source yet, so the page says so. Never
// fill it with examples: someone could believe a lift is open, or a run safe.
export function AlertsScreen() {
  const navigation = useNavigation<Nav>();
  return (
    <Screen>
      <Header title="Alerts & Updates" onBack={() => navigation.goBack()} />
      <EmptyState icon="🔔" title="No live alerts yet">
        SnoWeGo doesn’t know yet which lifts and runs are open. Check the resort’s own app or the
        signs at the lifts before you go.
      </EmptyState>
    </Screen>
  );
}
