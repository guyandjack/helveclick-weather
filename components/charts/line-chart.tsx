import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';

type Props = {
  values: number[];
  xLabels?: string[];
  height?: number;
  strokeColor?: string;
  strokeWidth?: number;
  tickEvery?: number;
  yTicks?: number;
  yFormatter?: (value: number) => string;
  yMin?: number;
  yMax?: number;
};

function buildPath(
  values: number[],
  width: number,
  height: number,
  paddingLeft: number,
  paddingRight: number,
  paddingTop: number,
  paddingBottom: number,
  domain: { min: number; max: number }
) {
  if (values.length < 2) return '';

  const w = Math.max(1, width - paddingLeft - paddingRight);
  const h = Math.max(1, height - paddingTop - paddingBottom);

  const min = domain.min;
  const max = domain.max;
  const range = max - min || 1;

  const points = values.map((v, index) => {
    const x = paddingLeft + (index / (values.length - 1)) * w;
    const y = paddingTop + ((max - v) / range) * h;
    return { x, y };
  });

  return points.reduce((d, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${d} L ${p.x} ${p.y}`), '');
}

export function LineChart({
  values,
  xLabels,
  height = 96,
  strokeColor = '#0a7ea4',
  strokeWidth = 2.5,
  tickEvery = 3,
  yTicks = 3,
  yFormatter,
  yMin,
  yMax,
}: Props) {
  const [width, setWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const nextWidth = Math.round(e.nativeEvent.layout.width);
    if (nextWidth !== width) setWidth(nextWidth);
  };

  const labelAreaHeight = xLabels && xLabels.length > 0 ? 18 : 0;
  const showYAxis = values.length >= 2;
  const paddingLeft = showYAxis ? 44 : 10;
  const paddingRight = 10;
  const paddingTop = 8;
  const paddingBottom = 6;
  const svgHeight = height + labelAreaHeight;

  const chartHeight = height;
  const domain = useMemo(() => {
    if (values.length === 0) return { min: 0, max: 1 };

    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);

    const min = typeof yMin === 'number' && Number.isFinite(yMin) ? yMin : dataMin;
    const max = typeof yMax === 'number' && Number.isFinite(yMax) ? yMax : dataMax;

    // Ensure a usable range (avoid flat line stuck at top).
    if (max - min === 0) {
      if (min === 0) return { min: 0, max: 1 };
      return { min: min - 1, max: max + 1 };
    }
    return { min, max };
  }, [values, yMax, yMin]);

  const path = useMemo(
    () => buildPath(values, width, chartHeight, paddingLeft, paddingRight, paddingTop, paddingBottom, domain),
    [chartHeight, domain, paddingBottom, paddingLeft, paddingRight, paddingTop, values, width]
  );

  const tickIndices = useMemo(() => {
    const n = values.length;
    if (!xLabels || n < 2) return [];
    const step = Math.max(1, Math.floor(tickEvery));
    const indices: number[] = [];
    for (let i = 0; i < n; i += step) indices.push(i);
    if (indices[indices.length - 1] !== n - 1) indices.push(n - 1);
    return indices;
  }, [tickEvery, values.length, xLabels]);

  const xForIndex = useMemo(() => {
    const n = values.length;
    const w = Math.max(1, width - paddingLeft - paddingRight);
    return (index: number) => paddingLeft + (index / Math.max(1, n - 1)) * w;
  }, [paddingLeft, paddingRight, values.length, width]);

  const yTicksData = useMemo(() => {
    if (!showYAxis) return [];
    const count = Math.max(2, Math.floor(yTicks));
    const min = domain.min;
    const max = domain.max;
    const range = max - min || 1;
    const h = Math.max(1, chartHeight - paddingTop - paddingBottom);
    const items: { value: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const value = max - t * range;
      const y = paddingTop + t * h;
      items.push({ value, y });
    }
    return items;
  }, [chartHeight, domain.max, domain.min, paddingBottom, paddingTop, showYAxis, yTicks]);

  const formatY = useMemo(() => {
    if (yFormatter) return yFormatter;
    return (v: number) => String(Math.round(v));
  }, [yFormatter]);

  return (
    <View style={[styles.container, { height: svgHeight }]} onLayout={onLayout}>
      {width > 0 && path ? (
        <Svg width={width} height={svgHeight}>
          {yTicksData.map((t, idx) => (
            <Line
              key={`hgrid-${idx}`}
              x1={paddingLeft}
              y1={t.y}
              x2={width - paddingRight}
              y2={t.y}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={1}
              strokeDasharray="3 8"
            />
          ))}

          {tickIndices.map((i) => {
            const x = xForIndex(i);
            return (
              <Line
                key={`grid-${i}`}
                x1={x}
                y1={paddingTop}
                x2={x}
                y2={chartHeight - 4}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={1}
                strokeDasharray="3 6"
              />
            );
          })}

          <Path
            d={path}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {yTicksData.map((t, idx) => (
            <SvgText
              key={`ylabel-${idx}`}
              x={paddingLeft - 6}
              y={t.y + 4}
              fontSize="11"
              fill="rgba(255,255,255,0.82)"
              textAnchor="end">
              {formatY(t.value)}
            </SvgText>
          ))}

          {xLabels &&
            tickIndices.map((i) => {
              const label = xLabels[i];
              if (!label) return null;
              const x = xForIndex(i);
              return (
                <SvgText
                  key={`label-${i}`}
                  x={x}
                  y={chartHeight + labelAreaHeight - 4}
                  fontSize="11"
                  fill="rgba(255,255,255,0.82)"
                  textAnchor="middle">
                  {label}
                </SvgText>
              );
            })}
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
