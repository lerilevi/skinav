import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';

import { EmptyState } from '../components/EmptyState';
import { Header } from '../components/Header';
import { Screen } from '../components/Screen';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// SCREEN 11 — Friends. Needs the backend: see the build order in PROGRESS.md.
export function FriendsScreen() {
  const navigation = useNavigation<Nav>();
  return (
    <Screen>
      <Header title="Friends" onBack={() => navigation.goBack()} />
      <EmptyState icon="👥" title="Friends are coming later">
        You’ll be able to see your friends on the map. For now, SnoWeGo never shares your location
        with anyone.
      </EmptyState>
    </Screen>
  );
}
