import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/themed-view';
import { searchLocalities } from '@/services/geocoding.service';
import type { Locality } from '@/types/locality';
import { useWeather } from '@/store/weather-context';
import { PrimaryButton } from '@/components/ui/primary-button';
import { DynamicBackground } from '@/components/weather/dynamic-background';
import { WeatherText } from '@/components/weather/weather-text';
import { ThemedTextInput } from '@/components/ui/themed-text-input';

type SearchState = 'idle' | 'loading' | 'error';

export default function SearchModal() {
  const { setActiveLocality, loadCurrentLocation, recents } = useWeather();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Locality[]>([]);
  const [state, setState] = useState<SearchState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  const normalizedQuery = useMemo(() => query.trim(), [query]);

  useEffect(() => {
    if (!normalizedQuery) {
      setResults([]);
      setState('idle');
      setErrorMessage(null);
      return;
    }

    const id = ++requestIdRef.current;
    const handle = setTimeout(async () => {
      setState('loading');
      setErrorMessage(null);
      try {
        const next = await searchLocalities({ query: normalizedQuery, count: 10, language: 'fr' });
        if (requestIdRef.current !== id) return;
        setResults(next);
        setState('idle');
      } catch (e) {
        if (requestIdRef.current !== id) return;
        setResults([]);
        setState('error');
        setErrorMessage(e instanceof Error ? e.message : 'Erreur de recherche');
      }
    }, 350);

    return () => clearTimeout(handle);
  }, [normalizedQuery]);

  const listData = normalizedQuery ? results : recents;

  return (
    <ThemedView style={[styles.container, { paddingTop: 16 + insets.top, backgroundColor: 'transparent' }]}>
      <DynamicBackground weatherType="cloudy" isDay={true} />
      <WeatherText type="title">Recherche</WeatherText>

      <ThemedTextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Ville, localité…"
        autoCorrect={false}
        autoCapitalize="words"
        variant="glass"
        returnKeyType="search"
      />

      <View style={styles.actionsRow}>
        <PrimaryButton
          label="Utiliser ma localisation"
          style={styles.primaryInline}
          onPress={async () => {
            setActionErrorMessage(null);
            try {
              await loadCurrentLocation();
              router.back();
            } catch (e) {
              setActionErrorMessage(e instanceof Error ? e.message : 'Impossible d’utiliser la localisation.');
            }
          }}
        />

        <Pressable style={styles.ghostButton} onPress={() => router.back()}>
          <WeatherText style={styles.ghostButtonText}>Fermer</WeatherText>
        </Pressable>
      </View>

      {!!actionErrorMessage && <WeatherText style={styles.errorText}>{actionErrorMessage}</WeatherText>}

      {state === 'loading' && <WeatherText style={styles.hint}>Recherche en cours…</WeatherText>}
      {state === 'error' && <WeatherText style={styles.errorText}>{errorMessage ?? 'Erreur'}</WeatherText>}

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          !normalizedQuery && recents.length > 0 ? (
            <WeatherText type="subtitle" style={styles.sectionTitle}>
              Récents
            </WeatherText>
          ) : null
        }
        renderItem={({ item }) => {
          const subtitle = item.admin1 && item.country ? `${item.admin1} · ${item.country}` : item.country ?? item.admin1 ?? '';
          const isSelecting = selectingId === item.id;
          return (
            <Pressable
              disabled={state === 'loading' || isSelecting}
              style={({ pressed }) => [
                styles.row,
                pressed ? styles.rowPressed : undefined,
                isSelecting ? styles.rowSelecting : undefined,
              ]}
              onPress={async () => {
                setActionErrorMessage(null);
                setSelectingId(item.id);
                try {
                  await setActiveLocality(item);
                  setSelectingId(null);
                  router.back();
                } catch (e) {
                  setSelectingId(null);
                  setActionErrorMessage(e instanceof Error ? e.message : 'Impossible de charger la météo.');
                }
              }}>
              <WeatherText type="defaultSemiBold">{item.name}</WeatherText>
              {!!subtitle && <WeatherText tone="secondary" style={styles.rowSubtitle}>{subtitle}</WeatherText>}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          normalizedQuery ? (
            <WeatherText style={styles.hint}>Aucun résultat</WeatherText>
          ) : (
            <WeatherText style={styles.hint}>Tape un nom de ville pour commencer</WeatherText>
          )
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryInline: {
    flex: 1,
  },
  ghostButton: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  ghostButtonText: {
    textAlign: 'center',
    fontWeight: '600',
    opacity: 0.9,
  },
  list: {
    paddingBottom: 20,
    gap: 10,
  },
  sectionTitle: {
    marginTop: 6,
    marginBottom: 2,
  },
  row: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  rowPressed: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  rowSelecting: {
    borderColor: '#0a7ea4',
    backgroundColor: 'rgba(10,126,164,0.14)',
  },
  rowSubtitle: {
    opacity: 0.7,
  },
  hint: {
    opacity: 0.75,
  },
  errorText: {
    color: 'rgba(254,202,202,0.98)',
  },
});
