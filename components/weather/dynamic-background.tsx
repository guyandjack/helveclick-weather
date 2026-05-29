import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import type { WeatherType } from '@/types/weather';
import type { LocalityType } from '@/types/locality';
import { LocalityBackdrop } from '@/components/weather/locality-backdrop';

type Props = {
  weatherType: WeatherType;
  isDay: boolean | null;
  localityType?: LocalityType;
};

function gradientFor(weatherType: WeatherType, isDay: boolean, localityType?: LocalityType) {
  if (isDay) {
    switch (weatherType) {
      case 'sunny':
        if (localityType === 'mountain') return ['#C9F3FF', '#7DD6FF', '#2B8DFF'] as const;
        if (localityType === 'city') return ['#D4E6F5', '#88BCE6', '#2F7EBF'] as const;
        return ['#BEE8FF', '#6CCBFF', '#2B8DFF'] as const;
      case 'cloudy':
        if (localityType === 'mountain') return ['#E6F0FA', '#B8CADB', '#738AA7'] as const;
        return ['#DCE6F2', '#A9BCD0', '#6F87A6'] as const;
      case 'rain':
        if (localityType === 'seaside') return ['#CDE7F4', '#6EA8C7', '#2E5E7A'] as const;
        return ['#C9D7E5', '#7E95AD', '#3E5D7A'] as const;
      case 'snow':
        return ['#F4FAFF', '#D7E7F5', '#A2BED8'] as const;
      case 'thunderstorm':
        return ['#C7D0E4', '#566580', '#1E2A3A'] as const;
    }
  }

  switch (weatherType) {
    case 'sunny':
      return ['#101B3A', '#0A1026', '#050813'] as const;
    case 'cloudy':
      return ['#151C2E', '#0F1425', '#070A12'] as const;
    case 'rain':
      return ['#121A2C', '#0B1020', '#050813'] as const;
    case 'snow':
      return ['#10162A', '#0A0F1F', '#050813'] as const;
    case 'thunderstorm':
      return ['#0E1022', '#070814', '#02030A'] as const;
  }
}

export function DynamicBackground({ weatherType, isDay, localityType }: Props) {
  const day = isDay ?? true;
  const colors = useMemo(() => gradientFor(weatherType, day, localityType), [day, localityType, weatherType]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[...colors]} style={StyleSheet.absoluteFill} />
      <LocalityBackdrop localityType={localityType} isDay={day} />
      <View style={styles.overlay} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
});
