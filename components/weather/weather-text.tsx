import { StyleSheet, Text, type TextProps } from 'react-native';

export type WeatherTextProps = TextProps & {
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle';
  tone?: 'primary' | 'secondary';
};

/**
 * Text optimized for the gradient/illustrated weather backgrounds.
 * We intentionally force light text to guarantee contrast, regardless of system theme.
 */
export function WeatherText({ style, type = 'default', tone = 'primary', ...rest }: WeatherTextProps) {
  return (
    <Text
      style={[
        styles.base,
        tone === 'secondary' ? styles.secondary : styles.primary,
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    color: 'rgba(255,255,255,0.94)',
  },
  primary: {
    color: 'rgba(255,255,255,0.96)',
  },
  secondary: {
    color: 'rgba(255,255,255,0.82)',
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});

