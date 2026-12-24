# BMOX 13.2 — Animated logo

Apply on top of the delivered BMOX 13.1 founder-services update.

## Behavior

- The supplied silver/blue B monogram replaces the letter tile in the shared BrandMark used by headers, navigation, authentication and loading screens.
- A dark opening screen introduces the logo with a gentle scale/fade and a single light sweep. Animation duration is approximately two seconds after the asset and accessibility preference are ready.
- It plays once each time the app root opens, including a browser reload, and does not replay during page navigation.
- Skip is available immediately. Reduced-motion users get a brief static screen. A 3.5-second watchdog prevents a missing asset or unresolved accessibility check from keeping the overlay open. Image failure dismisses it immediately.
- Authentication and route processing remain mounted behind the overlay.
- Configured app icon, adaptive icon, native splash image and browser favicon use the same asset. The display release is 13.2.

## Apply and check

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_13_2_Animated_Logo.patch &&
git apply ../BMOX_13_2_Animated_Logo.patch &&
npm run check &&
node scripts/test-brand-intro.cjs
```

No new dependency installation or database migration is needed.

Preview with `npx expo start --web --clear`. Check the intro on a phone-sized viewport and desktop, Skip, reduced motion, Arabic, and navigation after dismissal. Refresh to replay it. A physical iPhone/Android check is still required for device-specific rendering.

## Publish to the existing website

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

Keep the project's own existing `.env.local`. Validation in the delivery workspace used placeholder environment values only; do not reuse that workspace's generated `dist` folder. Export locally using your real existing configuration before deploying.

The production URL remains https://bmox.expo.app. Native installed app icons and the native launch screen require a new native build; a web deployment or JavaScript update alone cannot replace those OS resources. Expo Go retains its own app icon. A previously saved home-screen shortcut may need removal and re-addition to refresh its cached icon.

## Validation and limits

- ESLint and TypeScript checks.
- Actual BrandIntro lifecycle exercised through a mocked React Native test harness: completion, Skip/finish-once, missing image, reduced motion, rejected/pending accessibility query, and unmount cleanup.
- Expo JavaScript/assets export for web, iOS and Android; this is not a native binary build.
- Clean-baseline binary patch application and byte comparison.
- Browser preview was unavailable in this workspace. These checks do not establish visual quality or frame rate on a physical device.

## Artwork provenance

User reference: `ChatGPT Image Sep 26, 2026, 03_47_20 AM.png`.
Final project asset: `assets/brand/bmox-metallic.png` (opaque square PNG).
The image tool prepared a production icon from the supplied reference. Existing source pixels were not altered by shell/Python image processing.

Generation prompt:

> Use case: precise-object-edit. Asset type: production mobile app icon, square 1024x1024. Edit the attached image into a clean icon asset. Preserve the EXACT recognizable metallic silver and electric-blue folded geometric B monogram, its original shape, cutouts, perspective and orientation. Do not invent a new logo or add letters/text. Remove only the surrounding environment: floor, reflections, large background spotlight and empty scenic space. Place the isolated existing monogram centered on a solid very dark navy #050D19 opaque background. The mark must fit inside the central 64% of the square width and height, with ample equal padding for Android adaptive-icon cropping. Keep subtle cyan rim light directly on the mark, but no broad external glow. No border, no rounded-square frame (OS applies the mask), no words, no watermark. Output a single square icon.

The generated output is 1254 × 1254; Expo handles icon sizing for its target outputs. In-app layout controls the image display size without modifying the asset.
