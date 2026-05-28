import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { searchLocalities } from '@/services/geocoding.service';
import type { Locality } from '@/types/locality';
import { useWeather } from '@/store/weather-context';

type SearchState = 'idle' | 'loading' | 'error';

export default function SearchModal() {
  const { setActiveLocality, loadCurrentLocation, recents } = useWeather();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Locality[]>([]);
  const [state, setState] = useState<SearchState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    <ThemedView style={[styles.container, { paddingTop: 16 + insets.top }]}>
      <ThemedText type="title">Recherche</ThemedText>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Ville, localité…"
        autoCorrect={false}
        autoCapitalize="words"
        style={styles.input}
        returnKeyType="search"
      />

      <View style={styles.actionsRow}>
        <Pressable
          style={styles.secondaryButton}
          onPress={async () => {
            await loadCurrentLocation();
            router.back();
          }}>
          <ThemedText style={styles.secondaryButtonText}>Utiliser ma localisation</ThemedText>
        </Pressable>

        <Pressable style={styles.ghostButton} onPress={() => router.back()}>
          <ThemedText style={styles.ghostButtonText}>Fermer</ThemedText>
        </Pressable>
      </View>

      {state === 'loading' && <ThemedText style={styles.hint}>Recherche en cours…</ThemedText>}
      {state === 'error' && <ThemedText style={styles.errorText}>{errorMessage ?? 'Erreur'}</ThemedText>}

      <FlatList
        data={listData}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          !normalizedQuery && recents.length > 0 ? (
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Récents
            </ThemedText>
          ) : null
        }
        renderItem={({ item }) => {
          const subtitle = item.admin1 && item.country ? `${item.admin1} · ${item.country}` : item.country ?? item.admin1 ?? '';
          return (
            <Pressable
              style={styles.row}
              onPress={async () => {
                await setActiveLocality(item);
                router.back();
              }}>
              <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
              {!!subtitle && <ThemedText style={styles.rowSubtitle}>{subtitle}</ThemedText>}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          normalizedQuery ? (
            <ThemedText style={styles.hint}>Aucun résultat</ThemedText>
          ) : (
            <ThemedText style={styles.hint}>Tape un nom de ville pour commencer</ThemedText>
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
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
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
    borderColor: 'rgba(0,0,0,0.08)',
    gap: 4,
  },
  rowSubtitle: {
    opacity: 0.7,
  },
  hint: {
    opacity: 0.75,
  },
  errorText: {
    color: '#C62828',
  },
});
