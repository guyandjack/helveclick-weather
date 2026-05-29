import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { useWeather } from '@/store/weather-context';
import { PrimaryButton } from '@/components/ui/primary-button';
import { DynamicBackground } from '@/components/weather/dynamic-background';
import { WeatherText } from '@/components/weather/weather-text';

export default function FavoritesScreen() {
  const { favorites, removeFavorite, setActiveLocality } = useWeather();
  const insets = useSafeAreaInsets();
  const [actionError, setActionError] = React.useState<string | null>(null);

  return (
    <ThemedView style={[styles.container, { paddingTop: 16 + insets.top, backgroundColor: 'transparent' }]}>
      <DynamicBackground weatherType="cloudy" isDay={true} />
      <WeatherText type="title">Favoris</WeatherText>
      {!!actionError && <WeatherText style={styles.errorText}>{actionError}</WeatherText>}

      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable
              style={styles.rowMain}
              onPress={async () => {
                setActionError(null);
                try {
                  await setActiveLocality(item);
                  router.navigate('/');
                } catch (e) {
                  setActionError(e instanceof Error ? e.message : 'Impossible de charger la météo.');
                }
              }}>
              <WeatherText type="defaultSemiBold">{item.name}</WeatherText>
              <WeatherText tone="secondary" style={styles.hint}>
                {item.admin1 ? `${item.admin1} · ` : ''}
                {item.country ?? ''}
              </WeatherText>
            </Pressable>
            <Pressable onPress={() => removeFavorite(item.id)} style={styles.deleteButton}>
              <WeatherText style={styles.deleteText}>Supprimer</WeatherText>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <WeatherText tone="secondary" style={styles.hint}>
              Aucun favori pour l’instant. Ajoute une ville depuis l’écran Aujourd’hui.
            </WeatherText>
            <PrimaryButton label="Rechercher une ville" onPress={() => router.push('/modal')} />
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 14,
  },
  errorText: {
    color: '#C62828',
  },
  list: {
    gap: 10,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 12,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  deleteButton: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(239,68,68,0.18)',
  },
  deleteText: {
    color: 'rgba(254,202,202,0.98)',
    fontWeight: '600',
  },
  hint: {
    opacity: 0.75,
  },
  empty: {
    gap: 12,
    marginTop: 6,
  },
});
