import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton } from '@/components/ui/primary-button';
import { ForecastView } from '@/components/weather/forecast-view';
import { useWeather } from '@/store/weather-context';

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const {
    isHydrated,
    status,
    error,
    activeLocality,
    forecast,
    isForecastStale,
    refresh,
    loadCurrentLocation,
    isFavorite,
    toggleFavorite,
  } = useWeather();

  const containerStyle = useMemo(
    () => [styles.container, { paddingTop: 16 + insets.top }],
    [insets.top]
  );

  const [autoOpenedSearch, setAutoOpenedSearch] = useState(false);

  useEffect(() => {
    if (autoOpenedSearch) return;
    if (!isHydrated) return;
    if (forecast) return;
    if (status !== 'idle') return;

    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted) {
          setAutoOpenedSearch(true);
          router.push('/modal');
        }
      } catch {
        // No-op
      }
    })();
  }, [autoOpenedSearch, forecast, isHydrated, status]);

  if (!forecast) {
    return (
      <ThemedView style={containerStyle}>
        <ThemedText type="title">Helveclick Weather</ThemedText>
        <ThemedText style={styles.subtitle}>
          {status === 'loading'
            ? 'Chargement...'
            : 'Choisis une ville ou utilise ta localisation pour afficher la météo.'}
        </ThemedText>

        {status === 'error' && (
          <ThemedText style={styles.errorText}>{error?.message ?? 'Une erreur est survenue.'}</ThemedText>
        )}

        <View style={styles.actionsRow}>
          <PrimaryButton label="Utiliser ma localisation" onPress={() => loadCurrentLocation()} />
          <Pressable style={styles.secondaryButton} onPress={() => router.push('/modal')}>
            <ThemedText style={styles.secondaryButtonText}>Rechercher une ville</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  const favorite = activeLocality ? isFavorite(activeLocality.id) : false;

  return (
    <ForecastView
      mode="today"
      containerStyle={{ paddingTop: 16 + insets.top }}
      status={status}
      error={error}
      isForecastStale={isForecastStale}
      activeLocality={activeLocality}
      forecast={forecast}
      isFavorite={favorite}
      onToggleFavorite={() => {
        if (activeLocality) toggleFavorite(activeLocality);
      }}
      onRefresh={() => refresh()}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  subtitle: {
    opacity: 0.8,
  },
  errorText: {
    color: '#C62828',
  },
  actionsRow: {
    gap: 10,
    marginTop: 10,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  secondaryButtonText: {
    textAlign: 'center',
    fontWeight: '600',
  },
});
