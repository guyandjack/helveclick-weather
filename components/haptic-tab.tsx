import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';

export function HapticTab(props: BottomTabBarButtonProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const rippleColor =
    colorScheme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(10,126,164,0.18)';

  return (
    <PlatformPressable
      {...props}
      pressColor={rippleColor}
      pressOpacity={0.65}
      android_ripple={{ color: rippleColor, borderless: false }}
      style={[
        props.style,
        {
          borderRadius: 14,
          overflow: 'hidden',
        },
      ]}
      onPressIn={(ev) => {
        if (Platform.OS === 'ios') {
          // Add a soft haptic feedback when pressing down on the tabs.
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        props.onPressIn?.(ev);
      }}
    />
  );
}
