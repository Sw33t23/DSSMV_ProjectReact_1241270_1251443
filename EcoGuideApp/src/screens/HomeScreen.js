import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getBadgeProgress } from '../domain/ecoRules';

export function HomeScreen({ user, onOpenLeaderboard }) {
  const totalPoints = Number(user?.total_points) || 0;
  const { current, next, progressRatio } = getBadgeProgress(totalPoints);

  return (
    <View>
      <Text style={styles.greeting}>🌱 Olá, {user?.username}!</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Os Teus Pontos</Text>
        <Text style={styles.pointsBig}>{totalPoints} pts</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Medalha Atual</Text>
        <Text style={styles.badgeTitle}>
          {current.icon} Nível {current.level}: {current.title}
        </Text>
        <Text style={styles.progressLabel}>
          {next
            ? `Progresso para o Nível ${next.level}: ${totalPoints}/${next.minPoints} pts`
            : 'Nível máximo atingido!'}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
        </View>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={onOpenLeaderboard}>
        <Text style={styles.primaryBtnText}>🏆 VER LEADERBOARD GLOBAL</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: { fontSize: 22, fontWeight: '700', color: '#1b3a28', textAlign: 'center', marginBottom: 16 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  cardLabel: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
  pointsBig: { fontSize: 32, fontWeight: '800', color: '#2e9e5b', textAlign: 'center', marginTop: 4 },
  badgeTitle: { fontSize: 16, fontWeight: '700', color: '#1b3a28', textAlign: 'center', marginTop: 6 },
  progressLabel: { fontSize: 12, color: '#6b7280', marginTop: 10, marginBottom: 6 },
  progressTrack: { height: 8, backgroundColor: '#e5e7eb', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#2e9e5b' },
  primaryBtn: {
    backgroundColor: '#2e9e5b',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
});