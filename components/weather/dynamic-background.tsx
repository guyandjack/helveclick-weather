import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import type { WeatherType } from '@/types/weather';

type Props = {
  weatherType: WeatherType;
  isDay: boolean | null;
};

function gradientFor(weatherType: WeatherType, isDay: boolean) {
  if (isDay) {
    switch (weatherType) {
      case 'sunny':
        return ['#BEE8FF', '#6CCBFF', '#2B8DFF'] as const;
      case 'cloudy':
        return ['#DCE6F2', '#A9BCD0', '#6F87A6'] as const;
      case 'rain':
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

export function DynamicBackground({ weatherType, isDay }: Props) {
  const day = isDay ?? true;
  const colors = useMemo(() => gradientFor(weatherType, day), [day, weatherType]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[...colors]} style={StyleSheet.absoluteFill} />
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

