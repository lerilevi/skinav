import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { searchPlaces, type Place } from '../routing/places';
import { COLOR_NAME, liftName } from '../routing/words';
import { fonts, theme } from '../theme';
import { RunDot } from './RunDot';

type Filter = 'recent' | 'lift' | 'run';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'recent', label: 'Recent' },
  { id: 'lift', label: 'Lifts' },
  { id: 'run', label: 'Runs' },
];

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "Gondola", "Blue run · near Saulire 1". */
export function placeDetails(p: Place): string {
  const what =
    p.kind === 'lift'
      ? capital(liftName(p.liftType))
      : p.difficulty
        ? `${capital(COLOR_NAME[p.difficulty])} run`
        : 'Run, difficulty not known';
  return p.near ? `${what} · near ${p.near}` : what;
}

export function PlaceIcon({ place }: { place: Place }) {
  return (
    <View style={styles.icon}>
      {place.kind === 'lift' ? (
        <Text style={{ fontSize: 18 }}>🚡</Text>
      ) : (
        <RunDot difficulty={place.difficulty} size={16} />
      )}
    </View>
  );
}

/** Every named lift and run, with a search box. */
export function PlaceList({
  places,
  recent,
  onPick,
}: {
  places: Place[];
  recent: string[];
  onPick: (place: Place) => void;
}) {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>(recent.length > 0 ? 'recent' : 'lift');

  const shown = useMemo(() => {
    // A search looks everywhere, whatever list was open.
    if (text.trim()) return searchPlaces(places, text);
    if (filter === 'recent')
      return recent.flatMap((id) => places.find((p) => p.id === id) ?? []);
    return places.filter((p) => p.kind === filter);
  }, [places, recent, text, filter]);

  return (
    <View style={{ flex: 1 }}>
      {/* No `value`: the list redraws on every letter and must never change what is being typed. */}
      <TextInput
        onChangeText={setText}
        placeholder="Search lifts and runs"
        placeholderTextColor={theme.gray}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="always"
        style={styles.search}
      />
      {text.trim() ? null : (
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.id}
              onPress={() => setFilter(f.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === f.id }}
              style={[styles.filter, filter === f.id && styles.filterOn]}
            >
              <Text style={[styles.filterText, filter === f.id && { color: theme.white }]}>
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {text.trim()
              ? 'No lift or run with that name'
              : 'Places you go to will show up here'}
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onPick(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${placeDetails(item)}`}
            style={styles.row}
          >
            <PlaceIcon place={item} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.details}>{placeDetails(item)}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    marginHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(59,158,255,0.2)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: theme.white,
    fontSize: 15,
    fontFamily: fonts.semibold,
  },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  filter: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59,158,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  filterOn: { backgroundColor: 'rgba(59,158,255,0.18)', borderColor: theme.blueLight },
  filterText: { fontSize: 13, fontFamily: fonts.bold, color: theme.gray },
  list: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 8 },
  empty: {
    textAlign: 'center',
    color: theme.gray,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingTop: 40,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(59,158,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontFamily: fonts.bold, color: theme.white },
  details: { fontSize: 12, fontFamily: fonts.regular, color: theme.gray, marginTop: 2 },
  chevron: { fontSize: 22, color: theme.gray },
});
