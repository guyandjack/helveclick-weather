# Locality backdrops (MVP)

This folder is reserved for **fixed** locality background assets (city/mountain/countryside/lake/seaside).

The app currently supports plugging assets through `constants/locality-backdrops.ts`.

Notes:
- Raster images (`.png`, `.webp`) work out of the box with `require(...)`.
- Importing raw `.svg` files as React components often requires extra Metro/Expo configuration.
  If you provide SVGs, the simplest path is usually to provide them as React components (or SVG XML strings) so we can render them with `react-native-svg`.

