import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, theme } from '../theme';

/** What a page says when it has nothing to show. */
export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.body}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  icon: { fontSize: 56, marginBottom: 16 },
  title: {
    fontSize: 22,
    fontFamily: fonts.extrabold,
    color: theme.white,
    marginBottom: 8,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    color: theme.gray,
    textAlign: 'center',
    lineHeight: 21,
    fontFamily: fonts.regular,
  },
});
