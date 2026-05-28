import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LineChart } from '@/components/charts/line-chart';
import { DynamicBackground } from '@/components/weather/dynamic-background';
import { useWeather } from '@/store/weather-context';
import { weatherLabelFr } from '@/utils/weather-code';
import type { HourlyWeatherPoint } from '@/types/weather';

function formatHour(time: string) {
  // Open-Meteo timestamps are ISO-ish strings. For MVP display, a simple slice is robust.
  return time.length >= 16 ? time.slice(11, 16) : time;
}

function findCurrentHourIndex(hourly: HourlyWeatherPoint[], currentTime: string): number {
  const exact = hourly.findIndex((h) => h.time === currentTime);
  if (exact >= 0) return exact;
  const prefix = currentTime.slice(0, 13);
  const fuzzy = hourly.findIndex((h) => h.time.slice(0, 13) === prefix);
  return fuzzy >= 0 ? fuzzy : 0;
}

function forwardFill(values: (number | null | undefined)[]): number[] {
  let last = 0;
  const out: number[] = [];
  for (const v of values) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      last = v;
      out.push(v);
    } else {
      out.push(last);
    }
  }
  return out;
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const {
    isHydrated,
    status,
    error,
    activeLocality,
    forecast,
    refresh,
    loadCurrentLocation,
    isFavorite,
    toggleFavorite,
  } = useWeather();

  const containerStyle = useMemo(
    () => [styles.container, { paddingTop: 16 + insets.top }] as const,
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

  const initialIndex = useMemo(() => {
    if (!forecast) return 0;
    return findCurrentHourIndex(forecast.hourly, forecast.current.time);
  }, [forecast]);

  const [selectedHourIndex, setSelectedHourIndex] = useState<number>(initialIndex);

  useEffect(() => {
    // When new forecast arrives (or locality changes), reset focus to "now".
    if (forecast) setSelectedHourIndex(0);
  }, [forecast]);

  const visibleHourly = useMemo(() => {
    if (!forecast) return [];
    const start = findCurrentHourIndex(forecast.hourly, forecast.current.time);
    return forecast.hourly.slice(start, start + 24);
  }, [forecast]);

  const chartTemperature = useMemo(() => visibleHourly.map((h) => h.temperatureC), [visibleHourly]);
  const chartWind = useMemo(() => {
    const raw = visibleHourly.map((h) => h.windSpeedKmh);
    if (raw.every((v) => v == null)) return [];
    return forwardFill(raw);
  }, [visibleHourly]);

  const lastUpdatedLabel = useMemo(() => {
    if (!forecast) return null;
    try {
      return new Date(forecast.fetchedAtMs).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return null;
    }
  }, [forecast]);

  const selectedHourly = useMemo(() => {
    if (!forecast) return null;
    const start = findCurrentHourIndex(forecast.hourly, forecast.current.time);
    const index = Math.min(Math.max(selectedHourIndex, 0), visibleHourly.length - 1);
    return forecast.hourly[start + index] ?? forecast.hourly[start] ?? null;
  }, [forecast, selectedHourIndex, visibleHourly.length]);

  if (!forecast) {
    return (
      <ThemedView style={[containerStyle, { backgroundColor: 'transparent' }]}>
        <ThemedText type="title">Helveclick Weather</ThemedText>
        <ThemedText style={styles.subtitle}>
          {status === 'loading'
            ? 'Chargement...'
            : 'Choisis une ville ou utilise ta localisation pour afficher la météo.'}
        </ThemedText>

        {status === 'error' && (
          <ThemedText style={styles.errorText}>
            {error?.message ?? 'Une erreur est survenue.'}
          </ThemedText>
        )}

        <View style={styles.actionsRow}>
          <Pressable style={styles.primaryButton} onPress={() => loadCurrentLocation()}>
            <ThemedText style={styles.primaryButtonText}>Utiliser ma localisation</ThemedText>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => router.push('/modal')}>
            <ThemedText style={styles.secondaryButtonText}>Rechercher une ville</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    );
  }

  const localityLabel = activeLocality?.admin1
    ? `${activeLocality.name}, ${activeLocality.admin1}`
    : activeLocality?.name;
  const currentDate = forecast.current.time.slice(0, 10);
  const favorite = activeLocality ? isFavorite(activeLocality.id) : false;

  return (
    <ThemedView style={[containerStyle, { backgroundColor: 'transparent' }]}>
      <DynamicBackground
        weatherType={selectedHourly?.weatherType ?? forecast.current.weatherType}
        isDay={forecast.current.isDay}
      />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <ThemedText type="title">{Math.round(forecast.current.temperatureC)}°</ThemedText>
            <ThemedText style={styles.headerMeta}>
              {localityLabel ?? 'Localité'} · {currentDate}
            </ThemedText>
            <ThemedText style={styles.headerMeta}>
              {weatherLabelFr(forecast.current.weatherType)} · Ressenti{' '}
              {Math.round(forecast.current.apparentTemperatureC)}°
            </ThemedText>
            {lastUpdatedLabel && (
              <ThemedText style={styles.headerMeta}>
                {error ? 'Hors ligne · ' : ''}Mise à jour {lastUpdatedLabel}
              </ThemedText>
            )}
          </View>

          <View style={styles.headerActions}>
            {activeLocality && (
              <Pressable
                onPress={() => toggleFavorite(activeLocality)}
                style={styles.iconButton}
                accessibilityLabel={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
                <IconSymbol
                  size={24}
                  name={favorite ? 'heart.fill' : 'heart'}
                  color={favorite ? '#C62828' : '#808080'}
                />
              </Pressable>
            )}
            <Pressable onPress={() => refresh()} style={styles.iconButton} accessibilityLabel="Rafraîchir">
              <IconSymbol size={24} name="arrow.clockwise" color="#808080" />
            </Pressable>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <ThemedText type="defaultSemiBold">Nuages</ThemedText>
            <ThemedText>{forecast.current.cloudCoverPercent}%</ThemedText>
          </View>
          <View style={styles.metric}>
            <ThemedText type="defaultSemiBold">Pluie</ThemedText>
            <ThemedText>
              {forecast.current.precipitationProbabilityPercent == null
                ? '—'
                : `${Math.round(forecast.current.precipitationProbabilityPercent)}%`}
            </ThemedText>
          </View>
          <View style={styles.metric}>
            <ThemedText type="defaultSemiBold">Vent</ThemedText>
            <ThemedText>
              {Math.round(forecast.current.windSpeedKmh)} km/h (raf.{' '}
              {Math.round(forecast.current.windGustsKmh)})
            </ThemedText>
          </View>
          <View style={styles.metric}>
            <ThemedText type="defaultSemiBold">UV</ThemedText>
            <ThemedText>
              {forecast.current.uvIndex == null ? '—' : `${forecast.current.uvIndex.toFixed(1)}`}
            </ThemedText>
          </View>
        </View>

        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Prochaines heures
        </ThemedText>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hourlyList}>
          {visibleHourly.map((item, index) => {
            const isSelected = selectedHourly?.time === item.time;
            return (
              <Pressable
                key={item.time}
                onPress={() => setSelectedHourIndex(index)}
                style={[styles.hourCard, isSelected ? styles.hourCardSelected : undefined]}>
                <ThemedText type="defaultSemiBold">{formatHour(item.time)}</ThemedText>
                <ThemedText>{Math.round(item.temperatureC)}°</ThemedText>
                <ThemedText style={styles.hourHint}>{weatherLabelFr(item.weatherType)}</ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>

        {selectedHourly && (
          <View style={styles.focusCard}>
            <ThemedText type="defaultSemiBold">Détail — {formatHour(selectedHourly.time)}</ThemedText>
            <ThemedText>
              {weatherLabelFr(selectedHourly.weatherType)} · {Math.round(selectedHourly.temperatureC)}° · Pluie{' '}
              {selectedHourly.precipitationProbabilityPercent == null
                ? '—'
                : `${Math.round(selectedHourly.precipitationProbabilityPercent)}%`}
            </ThemedText>
          </View>
        )}

        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Éphémérides
        </ThemedText>
        <View style={styles.ephemerisCard}>
          <View style={styles.ephemerisRow}>
            <ThemedText type="defaultSemiBold">Lever</ThemedText>
            <ThemedText>
              {forecast.daily[0]?.sunrise ? forecast.daily[0].sunrise.slice(11, 16) : '—'}
            </ThemedText>
          </View>
          <View style={styles.ephemerisRow}>
            <ThemedText type="defaultSemiBold">Coucher</ThemedText>
            <ThemedText>
              {forecast.daily[0]?.sunset ? forecast.daily[0].sunset.slice(11, 16) : '—'}
            </ThemedText>
          </View>
        </View>

        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Graphes
        </ThemedText>
        <View style={styles.chartCard}>
          <ThemedText type="defaultSemiBold">Température (24h)</ThemedText>
          <LineChart values={chartTemperature} />
        </View>
        <View style={styles.chartCard}>
          <ThemedText type="defaultSemiBold">Vent (24h)</ThemedText>
          <LineChart values={chartWind} strokeColor="#1E3A8A" />
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 24,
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
  primaryButton: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '600',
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    gap: 2,
    flexShrink: 1,
  },
  headerMeta: {
    opacity: 0.85,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 10,
    borderRadius: 999,
    opacity: 0.9,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metric: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    width: '48%',
  },
  sectionTitle: {
    marginTop: 6,
  },
  hourlyList: {
    gap: 10,
    paddingVertical: 4,
  },
  hourCard: {
    width: 120,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 4,
  },
  hourCardSelected: {
    borderColor: '#0a7ea4',
  },
  hourHint: {
    opacity: 0.7,
  },
  focusCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 6,
  },
  ephemerisCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 10,
  },
  ephemerisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  chartCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 10,
  },
});
