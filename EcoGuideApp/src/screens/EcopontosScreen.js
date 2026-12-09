import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import { EcoActions } from '../flux/EcoActions';
import { getDistanceKm } from '../domain/ecoRules';

export function EcopontosScreen({ ecopontos, selectedEcoponto, onSelectDone }) {
  const handleFindNearest = async () => {
    if (!ecopontos.length) {
      Alert.alert('Sem ecopontos', 'Ainda não existem ecopontos na base de dados.');
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão GPS', 'Ativa a localização para encontrar o ecoponto mais próximo.');
      return;
    }

    const loc = await Location.getCurrentPositionAsync({});
    const { latitude, longitude } = loc.coords;

    let nearest = ecopontos[0];
    let minDist = getDistanceKm(latitude, longitude, nearest.latitude, nearest.longitude);

    for (const ep of ecopontos) {
      const dist = getDistanceKm(latitude, longitude, ep.latitude, ep.longitude);
      if (dist < minDist) {
        minDist = dist;
        nearest = ep;
      }
    }

    EcoActions.selectEcoponto(nearest);
    Alert.alert(
      'Ecoponto Mais Próximo',
      `${nearest.name} (${minDist.toFixed(2)} km). Selecionado para o registo!`
    );
    onSelectDone();
  };

  return (
    <View>
      <Text style={styles.sectionTitle}>📍 Ecopontos Disponíveis</Text>

      <TouchableOpacity style={styles.primaryBtn} onPress={handleFindNearest}>
        <Text style={styles.primaryBtnText}>ECOPONTO MAIS PRÓXIMO (GPS)</Text>
      </TouchableOpacity>

      {ecopontos.map((ep) => {
        const selected = selectedEcoponto?.id === ep.id;
        return (
          <TouchableOpacity
            key={ep.id}
            style={[styles.listItem, selected && styles.listItemSelected]}
            onPress={() => {
              EcoActions.selectEcoponto(ep);
              onSelectDone();
            }}
          >
            <Text style={styles.itemTitle}>{ep.name}</Text>
            <Text style={styles.itemSub}>
              Lat: {Number(ep.latitude).toFixed(4)} | Lon: {Number(ep.longitude).toFixed(4)}
            </Text>
            <Text style={styles.selectHint}>
              {selected ? '✅ Selecionado' : 'Tocar para registar reciclagem aqui'}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1b3a28', marginBottom: 12 },
  primaryBtn: {
    backgroundColor: '#2e9e5b',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 14,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 13,
    borderRadius: 10,
    marginBottom: 8,
  },
  listItemSelected: { borderWidth: 1.5, borderColor: '#2e9e5b', backgroundColor: '#f0fdf4' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  itemSub: { fontSize: 12, color: '#2e9e5b', fontWeight: '600', marginTop: 2 },
  selectHint: { fontSize: 12, color: '#4b5563', marginTop: 4 },
});