import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useWeather } from '@/store/weather-context';

export default function FavoritesScreen() {
  const { favorites, removeFavorite, setActiveLocality } = useWeather();
  const insets = useSafeAreaInsets();

  return (
    <ThemedView style={[styles.container, { paddingTop: 16 + insets.top }]}>
      <ThemedText type="title">Favoris</ThemedText>

      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable
              style={styles.rowMain}
              onPress={async () => {
                await setActiveLocality(item);
                router.navigate('/');
              }}>
              <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
              <ThemedText style={styles.hint}>
                {item.admin1 ? `${item.admin1} · ` : ''}
                {item.country ?? ''}
              </ThemedText>
            </Pressable>
            <Pressable onPress={() => removeFavorite(item.id)} style={styles.deleteButton}>
              <ThemedText style={styles.deleteText}>Supprimer</ThemedText>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <ThemedText style={styles.hint}>
            Aucun favori pour l’instant. Ajoute une ville depuis l’écran Aujourd’hui.
          </ThemedText>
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
  list: {
    gap: 10,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    borderRadius: 12,
    padding: 12,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  deleteButton: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(198,40,40,0.12)',
  },
  deleteText: {
    color: '#C62828',
    fontWeight: '600',
  },
  hint: {
    opacity: 0.75,
  },
});
