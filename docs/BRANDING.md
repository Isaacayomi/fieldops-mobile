# Launch branding

## Reconstructed logo

The approved source is `references/FieldOps Technician Workflow UI Board.png` (1536 × 1024). Following explicit authorization to reconstruct it, `assets/brand/fieldops-mark.svg` is the reusable vector source. It contains rectangles and Bézier paths, with no embedded raster, font glyph or substitute icon.

The visible mark occupies approximately 37 × 45 source pixels. Two 9 × 24 side bars flank a taller 9-wide center stem, with 5-unit gaps. The center has a rounded upper cap and a detached lower segment, separated by a curved rising cut. The SVG preserves this silhouette and its 37:45 proportions.

The small flattened reference does not resolve exact subpixel corner radii, center-cut curvature or original orange shading. Contours follow the visible silhouette; the fill uses approved safety orange `#C94B16` rather than invented shading. This is a reconstruction for review, not a recovered original brand master. Replace the source if original artwork becomes available.

## Assets and integration

Run `npm run brand:assets` to regenerate PNGs from the SVG with development-only `@resvg/resvg-js`:

| Asset                          | Dimensions  | Use                                                  |
| ------------------------------ | ----------- | ---------------------------------------------------- |
| `fieldops-mark.png`            | 224 × 272   | Transparent local mark for Brand                     |
| `splash-mark.png`              | 444 × 540   | Transparent native splash mark                       |
| `app-icon.png`                 | 1024 × 1024 | Opaque chalk app icon                                |
| `adaptive-icon-foreground.png` | 1024 × 1024 | Transparent Android foreground, inset for OS masking |

All assets live in `assets/brand/`. PNGs are rendered from vector geometry, not enlarged from the reference. `src/shared/brand/Brand.tsx` uses the local derivative by default, preserves aspect ratio with contain scaling and retains its optional image override. No SVG transformer or new runtime dependency is required.

The session-loading screen centers the mark, FieldOps wordmark in IBM Plex Sans Condensed, and “Field operations, simplified.” Typography remains graphite `#20272B` on chalk `#F5F3ED`. The accessible brand group announces the wordmark and tagline once.

Expo configuration supplies the native splash mark at an 80-unit width on chalk in both system appearances, plus the app icon and Android adaptive foreground. Native splash uses the mark alone; in-app loading supplies the complete wordmark/tagline lockup. No delays, animations, session behavior or navigation changes were added.

## Verification boundary

Native splash/icon changes require a new native build. Expo Go does not faithfully reproduce the release splash; verify Android and iOS release builds. Bundle exports validate compilation, not device appearance. See the [Expo splash documentation](https://docs.expo.dev/versions/latest/sdk/splash-screen/).

The brand stack uses a 4-unit gap to keep the wordmark and tagline close to the mark. The logo PNGs retain transparent backgrounds. `plugins/withTransparentSplashIcon.js` runs after Expo's splash plugin and explicitly clears the native Android splash icon backdrop using both AndroidX and platform theme attributes; the full splash background remains chalk. This native theme adjustment requires a rebuilt app and does not customize Expo Go's own launch screen.

## Android status-bar compatibility

On the reported Android 10/11 Expo Go device, the previous native window-theme change did not change Expo Go's compiled theme. A decor-view background also cannot paint through an opaque system status-bar window. SDK 57's Expo StatusBar wrapper forwards icon style and visibility only, leaving legacy translucency unconfigured.

The root now uses `SystemStatusBar`: Android API <35 receives a transparent **and translucent** React Native status bar, allowing the shell to paint behind it while its existing safe-area top padding protects content. Edge-to-edge native hosts ignore those legacy props. Android 15+ retains Expo StatusBar; both paths derive icon contrast from the focused screen background. Initial icon style/visibility is also configured through the Expo status-bar plugin. Root/nested stacks, tabs and inset calculations remain unchanged.

For Expo Go, stop and restart the Expo server normally, then fully close/reopen the project in Expo Go to refresh JavaScript and manifest settings. A Metro cache clear is not required; use `npx expo start --clear` only if an old bundle persists. FieldOps does not need an APK rebuild for this runtime compatibility change in Expo Go. Native splash/window/plugin theme changes still require a new development or release build and cannot rebuild Expo Go itself. Physical-device verification is pending; if black remains after reload, inspect the phone's per-app notch/display-cutout setting and Expo Go version rather than adding more safe-area padding.
