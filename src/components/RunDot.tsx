import React from 'react';
import { StyleSheet, View } from 'react-native';

import { RUN_COLOR, UNKNOWN_COLOR } from '../map/resortMapStyle';
import { theme } from '../theme';
import type { RunDifficulty } from '../types';

/** The run's colour as on the map. Black gets a light edge to show up. */
export function RunDot({ difficulty, size = 10 }: { difficulty?: RunDifficulty; size?: number }) {
  const color = difficulty ? RUN_COLOR[difficulty] : UNKNOWN_COLOR;
  const black = color === RUN_COLOR.advanced;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        black && styles.edge,
      ]}
    />
  );
}

const styles = StyleSheet.create({ edge: { borderWidth: 1.5, borderColor: theme.gray } });
