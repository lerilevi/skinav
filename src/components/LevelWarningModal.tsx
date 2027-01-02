import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLOR_NAME } from '../routing/words';
import { fonts, levelMeta, theme, type SkiLevel } from '../theme';
import type { RunDifficulty } from '../types';
import { GradientButton } from './GradientButton';
import { ModalShell } from './ModalShell';

interface Props {
  visible: boolean;
  difficulty: RunDifficulty | 'unknown';
  level: SkiLevel;
  onCancel: () => void;
  onContinue: () => void;
}

export function aboveLevelText(difficulty: RunDifficulty | 'unknown', level: SkiLevel): string {
  const run =
    difficulty === 'unknown'
      ? 'a run whose difficulty is not known'
      : `a ${COLOR_NAME[difficulty]} run`;
  return `There is no way at your level (${levelMeta[level].label}). This route has ${run}.`;
}

/** Asks once more before starting a route that is above the user's level. */
export function LevelWarningModal({ visible, difficulty, level, onCancel, onContinue }: Props) {
  return (
    <ModalShell visible={visible} onClose={onCancel}>
      <View style={styles.body}>
        <Text style={styles.icon}>⚠️</Text>
        <Text style={styles.title}>This may be too challenging</Text>
        <Text style={styles.text}>{aboveLevelText(difficulty, level)}</Text>
        <GradientButton label="Go back" onPress={onCancel} style={{ alignSelf: 'stretch' }} />
        <Pressable onPress={onContinue} accessibilityRole="button" style={styles.anyway}>
          <Text style={styles.anywayText}>Start anyway</Text>
        </Pressable>
      </View>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  body: { padding: 22, alignItems: 'center' },
  icon: { fontSize: 34, marginBottom: 10 },
  title: { fontSize: 18, fontFamily: fonts.extrabold, color: theme.white, textAlign: 'center' },
  text: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.regular,
    color: theme.ice,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  anyway: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.orange,
  },
  anywayText: { fontSize: 15, fontFamily: fonts.extrabold, color: theme.orange },
});
