import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BADGES } from '../domain/ecoRules';

export function BadgesScreen({ totalPoints }) {
  const pts = Number(totalPoints) || 0;

  return (
    <View>
      <Text style={styles.sectionTitle}>🎖️ Medalhas e Conquistas</Text>
      {BADGES.map((badge) => {
        const unlocked = pts >= badge.minPoints;
        return (
          <View key={badge.level} style={[styles.listItem, unlocked && styles.badgeUnlocked]}>
            <Text style={styles.itemTitle}>
              {unlocked ? '✅ Desbloqueada:' : '🔒 Bloqueada:'} {badge.icon} Nível{' '}
              {badge.level}: {badge.title} ({badge.minPoints}+ pts)
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1b3a28', marginBottom: 12 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 13,
    borderRadius: 10,
    marginBottom: 8,
  },
  badgeUnlocked: { borderLeftWidth: 4, borderLeftColor: '#2e9e5b' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
});