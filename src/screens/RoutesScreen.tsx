import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';

import { EmptyState } from '../components/EmptyState';
import { Header } from '../components/Header';
import { PlaceList } from '../components/PlaceList';
import { Screen } from '../components/Screen';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppContext';
import { useRouting } from '../state/useRouting';

type Nav = NativeStackNavigationProp<RootStackParamList>;

// SCREEN 5 — Routes. Pick where you want to go: any named lift or run.
export function RoutesScreen() {
  const navigation = useNavigation<Nav>();
  const { resort, recentPlaces, addRecentPlace } = useApp();
  const routing = useRouting(resort?.slug);

  return (
    <Screen edges={['top']}>
      <Header title="Where to?" subtitle={resort?.name} borderless />
      {!resort?.slug ? (
        <EmptyState icon="🧭" title="No routes here yet">
          SnoWeGo can only plan routes in Les 3 Vallées so far. You can change your resort in
          Profile.
        </EmptyState>
      ) : routing ? (
        <PlaceList
          places={routing.places}
          recent={recentPlaces}
          onPick={(to) => {
            addRecentPlace(to.id);
            navigation.navigate('RouteOptions', { to });
          }}
        />
      ) : (
        <EmptyState icon="🧭" title="Preparing routes…">
          This takes a moment the first time.
        </EmptyState>
      )}
    </Screen>
  );
}
