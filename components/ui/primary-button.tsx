import React from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';

type Props = PressableProps & {
  label: string;
};

export function PrimaryButton({ label, style, ...props }: Props) {
  return (
    <Pressable
      style={(state) => {
        const styleFromProp = typeof style === 'function' ? style(state) : style;
        return [styles.button, state.pressed ? styles.buttonPressed : undefined, styleFromProp];
      }}
      {...props}>
      <ThemedText style={styles.text}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  buttonPressed: {
    backgroundColor: '#086a8a',
  },
  text: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '600',
  },
});
