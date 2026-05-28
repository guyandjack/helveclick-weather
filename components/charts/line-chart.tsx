import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type Props = {
  values: number[];
  height?: number;
  strokeColor?: string;
  strokeWidth?: number;
};

function buildPath(values: number[], width: number, height: number) {
  if (values.length < 2) return '';

  const paddingX = 6;
  const paddingY = 6;
  const w = Math.max(1, width - paddingX * 2);
  const h = Math.max(1, height - paddingY * 2);

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values.map((v, index) => {
    const x = paddingX + (index / (values.length - 1)) * w;
    const y = paddingY + ((max - v) / range) * h;
    return { x, y };
  });

  return points.reduce((d, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${d} L ${p.x} ${p.y}`), '');
}

export function LineChart({
  values,
  height = 96,
  strokeColor = '#0a7ea4',
  strokeWidth = 2.5,
}: Props) {
  const [width, setWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const nextWidth = Math.round(e.nativeEvent.layout.width);
    if (nextWidth !== width) setWidth(nextWidth);
  };

  const path = useMemo(() => buildPath(values, width, height), [height, values, width]);

  return (
    <View style={[styles.container, { height }]} onLayout={onLayout}>
      {width > 0 && path ? (
        <Svg width={width} height={height}>
          <Path d={path} stroke={strokeColor} strokeWidth={strokeWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  placeholder: {
    flex: 1,
    opacity: 0.25,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
});

