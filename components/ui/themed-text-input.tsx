import React, { useMemo } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

type Variant = 'default' | 'glass';

type Props = TextInputProps & {
  variant?: Variant;
};

export function ThemedTextInput({ style, variant = 'default', placeholderTextColor, ...props }: Props) {
  const themeText = useThemeColor({}, 'text');
  const themeBackground = useThemeColor({}, 'background');

  const computedPlaceholderColor = useMemo(() => {
    if (placeholderTextColor) return placeholderTextColor;
    if (variant === 'glass') return 'rgba(255,255,255,0.72)';
    return themeText === '#11181C' ? 'rgba(17,24,28,0.55)' : 'rgba(236,237,238,0.55)';
  }, [placeholderTextColor, themeText, variant]);

  const inputStyle = useMemo(() => {
    if (variant === 'glass') return styles.glass;
    return [styles.default, { backgroundColor: themeBackground, borderColor: 'rgba(0,0,0,0.12)' }] as const;
  }, [themeBackground, variant]);

  const textColor = variant === 'glass' ? 'rgba(255,255,255,0.96)' : themeText;

  return (
    <TextInput
      {...props}
      placeholderTextColor={computedPlaceholderColor}
      style={[inputStyle, { color: textColor }, style]}
    />
  );
}

const base = {
  borderWidth: 1,
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 10,
} as const;

const styles = StyleSheet.create({
  default: {
    ...base,
  },
  glass: {
    ...base,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderColor: 'rgba(255,255,255,0.18)',
  },
});

