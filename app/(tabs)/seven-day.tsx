import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PrimaryButton } from '@/components/ui/primary-button';
import { ForecastView } from '@/components/weather/forecast-view';
import { useWeather } from '@/store/weather-context';

export default function SevenDayScreen() {
  const insets = useSafeAreaInsets();
  const { status, error, activeLocality, forecast, isForecastStale, refresh, isFavorite, toggleFavorite } = useWeather();

  const containerStyle = useMemo(
    () => [styles.container, { paddingTop: 16 + insets.top }],
    [insets.top]
  );

  if (!forecast) {
    return (
      <ThemedView style={containerStyle}>
        <ThemedText type="title">Helveclick Weather</ThemedText>
        <ThemedText style={styles.subtitle}>
          {status === 'loading'
            ? 'Chargement…'
            : status === 'error'
              ? error?.message ?? 'Impossible de charger la météo.'
              : 'Sélectionne une ville dans l’onglet Recherche.'}
        </ThemedText>
        <PrimaryButton label="Rechercher une ville" onPress={() => router.push('/modal')} />
      </ThemedView>
    );
  }

  const favorite = activeLocality ? isFavorite(activeLocality.id) : false;

  return (
    <ForecastView
      mode="seven-day"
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
});
