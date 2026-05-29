import type React from 'react';
import type { ImageSource } from 'expo-image';

export type LocalityBackdropDefinition =
  | {
      kind: 'image';
      source: ImageSource;
      contentFit?: 'cover' | 'contain';
      opacity?: number;
    }
  | {
      /**
       * Use this when your backdrop is an inline React component (for example, an SVG component).
       * Note: importing raw `.svg` files as components may require additional Expo/bundler config.
       */
      kind: 'component';
      Component: React.ComponentType<{ style?: unknown }>;
      opacity?: number;
    };

