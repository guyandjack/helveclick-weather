import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { getLocalityBackdrop } from '@/constants/locality-backdrops';
import type { LocalityType } from '@/types/locality';

type Props = {
  localityType?: LocalityType;
  isDay: boolean;
};

export function LocalityBackdrop({ localityType, isDay }: Props) {
  const definition = useMemo(
    () => getLocalityBackdrop({ localityType, isDay }),
    [isDay, localityType]
  );

  if (!definition) return null;

  const opacity = typeof definition.opacity === 'number' ? definition.opacity : 1;

  if (definition.kind === 'image') {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
        <Image
          source={definition.source}
          contentFit={definition.contentFit ?? 'contain'}
          style={styles.image}
        />
      </View>
    );
  }

  const BackdropComponent = definition.Component;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.componentContainer, { opacity }]}>
      <BackdropComponent style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    ...StyleSheet.absoluteFillObject,
  },
  componentContainer: {
    // Keep a consistent anchor so “landscape” assets feel stable across screens.
    justifyContent: 'flex-end',
  },
});

