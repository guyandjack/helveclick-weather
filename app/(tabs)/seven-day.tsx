import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useWeather } from '@/store/weather-context';
import { weatherLabelFr } from '@/utils/weather-code';

function formatDay(date: string) {
  // date format expected: YYYY-MM-DD
  return date;
}

export default function SevenDayScreen() {
  const { forecast } = useWeather();
  const insets = useSafeAreaInsets();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const containerStyle = useMemo(
    () => [styles.container, { paddingTop: 16 + insets.top }] as const,
    [insets.top]
  );

  const selected = useMemo(() => {
    if (!forecast) return null;
    return forecast.daily[selectedIndex] ?? forecast.daily[0] ?? null;
  }, [forecast, selectedIndex]);

  if (!forecast) {
    return (
      <ThemedView style={containerStyle}>
        <ThemedText type="title">7 jours</ThemedText>
        <ThemedText style={styles.hint}>Sélectionne une ville dans l’onglet Recherche.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={containerStyle}>
      <ThemedText type="title">7 jours</ThemedText>

      <FlatList
        data={forecast.daily}
        horizontal
        keyExtractor={(item) => item.date}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const isSelected = selected?.date === item.date;
          return (
            <Pressable
              onPress={() => setSelectedIndex(index)}
              style={[styles.card, isSelected ? styles.cardSelected : undefined]}>
              <ThemedText type="defaultSemiBold">{formatDay(item.date)}</ThemedText>
              <ThemedText>
                {Math.round(item.minTemperatureC)}° / {Math.round(item.maxTemperatureC)}°
              </ThemedText>
              <ThemedText style={styles.hint}>{weatherLabelFr(item.weatherType)}</ThemedText>
            </Pressable>
          );
        }}
      />

      {selected && (
        <View style={styles.detail}>
          <ThemedText type="defaultSemiBold">Détail — {formatDay(selected.date)}</ThemedText>
          <ThemedText>
            {weatherLabelFr(selected.weatherType)} · Min {Math.round(selected.minTemperatureC)}° · Max{' '}
            {Math.round(selected.maxTemperatureC)}°
          </ThemedText>
          {!!selected.sunrise && !!selected.sunset && (
            <ThemedText style={styles.hint}>
              Soleil: {selected.sunrise.slice(11, 16)} — {selected.sunset.slice(11, 16)}
            </ThemedText>
          )}
        </View>
      )}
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
    paddingVertical: 4,
  },
  card: {
    width: 160,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    gap: 4,
  },
  cardSelected: {
    borderColor: '#0a7ea4',
  },
  detail: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    gap: 6,
  },
  hint: {
    opacity: 0.75,
  },
});
