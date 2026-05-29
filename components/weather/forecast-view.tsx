import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { LineChart } from '@/components/charts/line-chart';
import { ThemedView } from '@/components/themed-view';
import { DynamicBackground } from '@/components/weather/dynamic-background';
import { WeatherText } from '@/components/weather/weather-text';
import { LoadingOverlay } from '@/components/ui/loading-overlay';
import { getSaintsForDate } from '@/services/saints.service';
import { getMoonPhaseForDate } from '@/services/moon-phase.service';
import type { Locality } from '@/types/locality';
import type { AppError } from '@/types/errors';
import type { DailyWeatherPoint, Forecast, HourlyWeatherPoint } from '@/types/weather';
import { weatherLabelFr } from '@/utils/weather-code';

type WeatherStatus = 'idle' | 'loading' | 'ready' | 'error';
type Mode = 'today' | 'seven-day';

type Props = {
  mode: Mode;
  status: WeatherStatus;
  error: AppError | null;
  isForecastStale: boolean;
  activeLocality: Locality | null;
  forecast: Forecast;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onRefresh: () => void;
  containerStyle?: object;
};

function formatHour(time: string) {
  return time.length >= 16 ? time.slice(11, 16) : time;
}

function hourTickLabel(time: string) {
  const hh = time.length >= 13 ? time.slice(11, 13) : time.slice(0, 2);
  return `${hh}h`;
}

function toLocalDateNoon(dateIso: string): Date {
  return new Date(`${dateIso}T12:00:00`);
}

function formatDateLine(dateIso: string) {
  const d = toLocalDateNoon(dateIso);
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'long' });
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

function hourlyForDate(hourly: HourlyWeatherPoint[], dateIso: string): HourlyWeatherPoint[] {
  return hourly.filter((h) => h.time.startsWith(dateIso)).slice(0, 24);
}

function pickMiddayHour(points: HourlyWeatherPoint[]): HourlyWeatherPoint | null {
  const midday = points.find((p) => p.time.includes('T12:'));
  return midday ?? points[0] ?? null;
}

export function ForecastView({
  mode,
  status,
  error,
  isForecastStale,
  activeLocality,
  forecast,
  isFavorite,
  onToggleFavorite,
  onRefresh,
  containerStyle,
}: Props) {
  const [selectedHourIndex, setSelectedHourIndex] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  useEffect(() => {
    // Reset selection when a new forecast comes in.
    setSelectedHourIndex(0);
    setSelectedDayIndex(0);
  }, [forecast.fetchedAtMs]);

  // Animations désactivées à la demande: aucun fade/translate sur le contenu.

  const todayDateIso = forecast.current.time.slice(0, 10);
  const selectedDaily: DailyWeatherPoint =
    mode === 'seven-day'
      ? forecast.daily[selectedDayIndex] ?? forecast.daily[0]
      : forecast.daily[0] ?? forecast.daily[0];
  const selectedDateIso = mode === 'seven-day' ? selectedDaily.date : todayDateIso;

  const visibleHourly = useMemo(() => {
    if (mode === 'seven-day') {
      return hourlyForDate(forecast.hourly, selectedDateIso);
    }
    const start = findCurrentHourIndex(forecast.hourly, forecast.current.time);
    return forecast.hourly.slice(start, start + 24);
  }, [forecast, mode, selectedDateIso]);

  const focusHour = useMemo(() => {
    if (mode === 'seven-day') return pickMiddayHour(visibleHourly);
    return visibleHourly[Math.min(selectedHourIndex, Math.max(0, visibleHourly.length - 1))] ?? visibleHourly[0] ?? null;
  }, [mode, selectedHourIndex, visibleHourly]);

  const headerLocalityName = activeLocality?.name ?? 'Localité';
  const headerDateLine = formatDateLine(selectedDateIso);
  const headerTemp = focusHour?.temperatureC ?? forecast.current.temperatureC;
  const headerFeels = focusHour?.apparentTemperatureC ?? forecast.current.apparentTemperatureC ?? null;
  const headerWeatherType = focusHour?.weatherType ?? forecast.current.weatherType;

  const saints = useMemo(() => getSaintsForDate(selectedDateIso), [selectedDateIso]);
  const saintsLabel = saints.length ? saints.slice(0, 3).join(', ') : null;
  const moonPhase = useMemo(() => getMoonPhaseForDate(selectedDateIso), [selectedDateIso]);

  const chartXLabels = useMemo(() => visibleHourly.map((h) => hourTickLabel(h.time)), [visibleHourly]);
  const chartTemperature = useMemo(() => visibleHourly.map((h) => h.temperatureC), [visibleHourly]);
  const chartWind = useMemo(() => {
    const raw = visibleHourly.map((h) => h.windSpeedKmh);
    if (raw.every((v) => v == null)) return [];
    return forwardFill(raw);
  }, [visibleHourly]);
  const chartPrecipMm = useMemo(() => {
    const raw = visibleHourly.map((h) => h.precipitationMm);
    if (raw.every((v) => v == null)) return [];
    return raw.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0));
  }, [visibleHourly]);
  const chartPrecipProb = useMemo(() => {
    const raw = visibleHourly.map((h) => h.precipitationProbabilityPercent);
    if (raw.every((v) => v == null)) return [];
    return raw.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0));
  }, [visibleHourly]);

  const backgroundWeather = headerWeatherType;

  const secondaryLine = `Temp. ${Math.round(headerTemp)}° · Ressenti ${
    headerFeels == null ? '—' : `${Math.round(headerFeels)}°`
  }`;

  const sunrise = selectedDaily?.sunrise;
  const sunset = selectedDaily?.sunset;

  const cloudCoverPercent =
    focusHour?.cloudCoverPercent ??
    (selectedDateIso === todayDateIso ? forecast.current.cloudCoverPercent : null);
  const uvIndex =
    focusHour?.uvIndex ??
    (selectedDateIso === todayDateIso ? forecast.current.uvIndex : null) ??
    selectedDaily?.uvIndexMax ??
    null;
  const precipProb =
    focusHour?.precipitationProbabilityPercent ??
    (selectedDateIso === todayDateIso ? forecast.current.precipitationProbabilityPercent : null);
  const windSpeed = focusHour?.windSpeedKmh ?? (selectedDateIso === todayDateIso ? forecast.current.windSpeedKmh : null);
  const windGusts = focusHour?.windGustsKmh ?? (selectedDateIso === todayDateIso ? forecast.current.windGustsKmh : null);

  const errorKind = useMemo(() => {
    if (!error) return null;
    if (error.code === 'NETWORK' || error.code === 'TIMEOUT') return 'network';
    if (error.code === 'API_ERROR') return 'service';
    if (error.code === 'INVALID_RESPONSE') return 'invalid';
    return 'unknown';
  }, [error]);

  const errorMetaLabel = useMemo(() => {
    if (!errorKind) return null;
    switch (errorKind) {
      case 'network':
        return 'Hors ligne';
      case 'service':
        return 'Service';
      case 'invalid':
        return 'Données';
      case 'unknown':
        return 'Erreur';
    }
  }, [errorKind]);

  const calloutTitle = useMemo(() => {
    if (!errorKind) return null;
    switch (errorKind) {
      case 'network':
        return 'Connexion limitée';
      case 'service':
        return 'Service indisponible';
      case 'invalid':
        return 'Réponse inattendue';
      case 'unknown':
        return 'Erreur de chargement';
    }
  }, [errorKind]);

  return (
    <ThemedView style={[styles.container, containerStyle, { backgroundColor: 'transparent' }]}>
      <DynamicBackground weatherType={backgroundWeather} isDay={forecast.current.isDay} localityType={activeLocality?.type} />
      {status === 'loading' && <LoadingOverlay label="Actualisation…" />}

      <View>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={status === 'loading'}
              onRefresh={onRefresh}
              enabled={status !== 'loading'}
              tintColor="rgba(255,255,255,0.85)"
            />
          }>
           <View style={styles.headerRow}>
             <View style={styles.headerLeft}>
              <WeatherText type="title">{headerLocalityName}</WeatherText>
              <WeatherText tone="secondary" style={styles.headerMeta}>{headerDateLine}</WeatherText>
              <WeatherText tone="secondary" style={styles.headerMeta}>{secondaryLine}</WeatherText>
              <WeatherText tone="secondary" style={styles.headerMeta}>
                {errorMetaLabel ? `${errorMetaLabel} · ` : ''}
                {isForecastStale ? 'Données périmées · ' : ''}
                {(() => {
                  try {
                    const t = new Date(forecast.fetchedAtMs).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                    return `Mise à jour ${t}`;
                  } catch {
                    return 'Mise à jour —';
                  }
                })()}
              </WeatherText>
            </View>

            <View style={styles.headerActions}>
              {activeLocality && (
                <Pressable
                  onPress={onToggleFavorite}
                  disabled={status === 'loading'}
                  style={[styles.iconButton, status === 'loading' ? styles.iconButtonDisabled : undefined]}
                  accessibilityLabel={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
                  <IconSymbol size={24} name={isFavorite ? 'heart.fill' : 'heart'} color={isFavorite ? '#C62828' : '#808080'} />
                </Pressable>
              )}
              <Pressable
                onPress={onRefresh}
                disabled={status === 'loading'}
                style={[styles.iconButton, status === 'loading' ? styles.iconButtonDisabled : undefined]}
                accessibilityLabel="Rafraîchir">
                <IconSymbol size={24} name="arrow.clockwise" color="#808080" />
              </Pressable>
            </View>
          </View>

          {!!error && (
            <View style={styles.offlineCallout}>
              <WeatherText type="defaultSemiBold">{calloutTitle ?? 'Connexion limitée'}</WeatherText>
              <WeatherText tone="secondary" style={styles.offlineText}>
                {error.message}
                {'\n'}
                Affichage des dernières données connues{isForecastStale ? ' (elles peuvent être périmées).' : '.'}
              </WeatherText>
              <Pressable
                onPress={onRefresh}
                disabled={status === 'loading'}
                style={[styles.offlineButton, status === 'loading' ? styles.iconButtonDisabled : undefined]}>
                <WeatherText style={styles.offlineButtonText}>Réessayer</WeatherText>
              </Pressable>
            </View>
          )}

        <View style={styles.metricsGrid}>
          <View style={styles.metric}>
            <View style={styles.metricTitleRow}>
              <IconSymbol size={36} name="cloud.fill" color="rgba(255,255,255,0.90)" />
              <WeatherText type="defaultSemiBold">Nuages</WeatherText>
            </View>
            <WeatherText tone="secondary">
              {weatherLabelFr(headerWeatherType)}
              {cloudCoverPercent == null ? '' : ` · ${Math.round(cloudCoverPercent)}%`}
            </WeatherText>
          </View>
          <View style={styles.metric}>
            <View style={styles.metricTitleRow}>
              <IconSymbol size={36} name="cloud.rain.fill" color="rgba(255,255,255,0.90)" />
              <WeatherText type="defaultSemiBold">Pluie</WeatherText>
            </View>
            <WeatherText tone="secondary">
              {precipProb == null ? '—' : `${Math.round(precipProb)}%`}
            </WeatherText>
          </View>
          <View style={styles.metric}>
            <View style={styles.metricTitleRow}>
              <IconSymbol size={36} name="wind" color="rgba(255,255,255,0.90)" />
              <WeatherText type="defaultSemiBold">Vent</WeatherText>
            </View>
            <WeatherText tone="secondary">
              {windSpeed == null ? '—' : `${Math.round(windSpeed)} km/h`}
              {windGusts == null ? '' : ` (raf. ${Math.round(windGusts)})`}
            </WeatherText>
          </View>
          <View style={styles.metric}>
            <View style={styles.metricTitleRow}>
              <IconSymbol size={36} name="sun.max.fill" color="rgba(255,255,255,0.90)" />
              <WeatherText type="defaultSemiBold">UV</WeatherText>
            </View>
            <WeatherText tone="secondary">{uvIndex == null ? '—' : `${uvIndex.toFixed(1)}`}</WeatherText>
          </View>
        </View>

        <WeatherText type="subtitle" style={styles.sectionTitle}>
          {mode === 'today' ? 'Prochaines heures' : '7 jours'}
        </WeatherText>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {mode === 'today'
            ? visibleHourly.map((item, index) => {
                const isSelected = focusHour?.time === item.time;
                return (
                  <Pressable
                    key={item.time}
                    onPress={() => setSelectedHourIndex(index)}
                    style={[styles.card, isSelected ? styles.cardSelected : undefined]}>
                    <View style={styles.carouselRow}>
                      <IconSymbol
                        size={36}
                        name={
                          item.weatherType === 'sunny'
                            ? 'sun.max.fill'
                            : item.weatherType === 'rain'
                              ? 'cloud.rain.fill'
                              : item.weatherType === 'snow'
                                ? 'cloud.snow.fill'
                                : item.weatherType === 'thunderstorm'
                                  ? 'cloud.bolt.rain.fill'
                                  : 'cloud.fill'
                        }
                        color="rgba(255,255,255,0.90)"
                      />
                      <WeatherText type="defaultSemiBold">{formatHour(item.time)}</WeatherText>
                    </View>
                    <WeatherText tone="secondary">{Math.round(item.temperatureC)}°</WeatherText>
                    <WeatherText tone="secondary" style={styles.hint}>{weatherLabelFr(item.weatherType)}</WeatherText>
                  </Pressable>
                );
              })
            : forecast.daily.map((day, index) => {
                const isSelected = selectedDateIso === day.date;
                const d = toLocalDateNoon(day.date);
                const dayLabel = d.toLocaleDateString('fr-FR', { weekday: 'short' });
                const dateLabel = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
                return (
                  <Pressable
                    key={day.date}
                    onPress={() => setSelectedDayIndex(index)}
                    style={[styles.card, isSelected ? styles.cardSelected : undefined]}>
                    <View style={styles.carouselRow}>
                      <IconSymbol
                        size={36}
                        name={
                          day.weatherType === 'sunny'
                            ? 'sun.max.fill'
                            : day.weatherType === 'rain'
                              ? 'cloud.rain.fill'
                              : day.weatherType === 'snow'
                                ? 'cloud.snow.fill'
                                : day.weatherType === 'thunderstorm'
                                  ? 'cloud.bolt.rain.fill'
                                  : 'cloud.fill'
                        }
                        color="rgba(255,255,255,0.90)"
                      />
                      <WeatherText type="defaultSemiBold">{dayLabel}</WeatherText>
                    </View>
                    <WeatherText tone="secondary" style={styles.hint}>{dateLabel}</WeatherText>
                    <WeatherText tone="secondary">
                      {Math.round(day.minTemperatureC)}° / {Math.round(day.maxTemperatureC)}°
                    </WeatherText>
                    <WeatherText tone="secondary" style={styles.hint}>{weatherLabelFr(day.weatherType)}</WeatherText>
                  </Pressable>
                );
              })}
        </ScrollView>

        {mode === 'today' && focusHour && (
          <View style={styles.detailCard}>
            <WeatherText type="defaultSemiBold">Détail — {formatHour(focusHour.time)}</WeatherText>
            <WeatherText tone="secondary">
              {weatherLabelFr(focusHour.weatherType)} · {Math.round(focusHour.temperatureC)}° · Pluie{' '}
              {focusHour.precipitationProbabilityPercent == null ? '—' : `${Math.round(focusHour.precipitationProbabilityPercent)}%`}
            </WeatherText>
          </View>
        )}

        <WeatherText type="subtitle" style={styles.sectionTitle}>
          Éphémérides
        </WeatherText>
        <View style={styles.ephemerisCard}>
          <View style={styles.ephemerisRow}>
            <WeatherText type="defaultSemiBold">Lever</WeatherText>
            <WeatherText tone="secondary">{sunrise ? sunrise.slice(11, 16) : '—'}</WeatherText>
          </View>
          <View style={styles.ephemerisRow}>
            <WeatherText type="defaultSemiBold">Coucher</WeatherText>
            <WeatherText tone="secondary">{sunset ? sunset.slice(11, 16) : '—'}</WeatherText>
          </View>
          <View style={styles.ephemerisRow}>
            <WeatherText type="defaultSemiBold">Saint</WeatherText>
            <WeatherText tone="secondary">{saintsLabel ?? '—'}</WeatherText>
          </View>
          <View style={styles.ephemerisRow}>
            <WeatherText type="defaultSemiBold">Lune</WeatherText>
            <WeatherText tone="secondary">
              {moonPhase ? `${moonPhase.icon} ${moonPhase.labelFr}` : '—'}
            </WeatherText>
          </View>
        </View>

        <WeatherText type="subtitle" style={styles.sectionTitle}>
          Graphes
        </WeatherText>
        <View style={styles.chartCard}>
          <WeatherText type="defaultSemiBold">Température (24h)</WeatherText>
          <LineChart values={chartTemperature} xLabels={chartXLabels} tickEvery={3} strokeColor="#EF4444" yFormatter={(v) => `${Math.round(v)}°`} />
        </View>
        <View style={styles.chartCard}>
          <WeatherText type="defaultSemiBold">Vent (24h)</WeatherText>
          <LineChart
            values={chartWind}
            xLabels={chartWind.length ? chartXLabels : undefined}
            tickEvery={3}
            strokeColor="#FBBF24"
            yFormatter={(v) => `${Math.round(v)}`}
            yMin={0}
          />
        </View>
        <View style={styles.chartCard}>
          <WeatherText type="defaultSemiBold">Précipitations (24h)</WeatherText>
          <WeatherText tone="secondary" style={styles.chartHint}>Quantité (mm)</WeatherText>
          <LineChart
            values={chartPrecipMm}
            xLabels={chartPrecipMm.length ? chartXLabels : undefined}
            tickEvery={3}
            strokeColor="#3B82F6"
            yFormatter={(v) => `${v.toFixed(1)}`}
            yMin={0}
          />
          <WeatherText tone="secondary" style={styles.chartHint}>Probabilité (%)</WeatherText>
          <LineChart
            values={chartPrecipProb}
            xLabels={chartPrecipProb.length ? chartXLabels : undefined}
            tickEvery={3}
            strokeColor="rgba(59,130,246,0.65)"
            yFormatter={(v) => `${Math.round(v)}%`}
            yMin={0}
            yMax={100}
          />
        </View>
        </ScrollView>
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerLeft: {
    gap: 4,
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
  iconButtonDisabled: {
    opacity: 0.45,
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
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    width: '48%',
    gap: 4,
  },
  metricTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    marginTop: 6,
  },
  carousel: {
    gap: 10,
    paddingVertical: 4,
  },
  card: {
    width: 130,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 4,
  },
  carouselRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardSelected: {
    borderColor: '#0a7ea4',
  },
  hint: {
    opacity: 0.7,
  },
  detailCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 6,
  },
  ephemerisCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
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
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    gap: 10,
  },
  chartHint: {
    opacity: 0.75,
    marginTop: -2,
  },
  offlineCallout: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    backgroundColor: 'rgba(255,255,255,0.10)',
    gap: 8,
  },
  offlineText: {
    opacity: 0.82,
  },
  offlineButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  offlineButtonText: {
    fontWeight: '700',
  },
});
