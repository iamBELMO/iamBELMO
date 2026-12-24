# BMOX 13.2.1 — Logo loading timing

Apply after BMOX 13.2. No dependencies or database migration.

The previous global 3.5-second deadline included the PNG download. On a slower first load it could dismiss the intro before the logo appeared. The download now has a separate 10-second maximum. Once Image.onLoad fires, a new display budget begins and the normal two-second animation runs. Reduced-motion mode shows the static logo for 1.2 seconds. Skip remains immediately available; failed images still dismiss the overlay. Explicit image dimensions remove reliance on percentage sizing. A pending accessibility query falls back to reduced motion after one second.

This fixes a demonstrated timing defect; it does not establish that timing was the sole cause on the user's device. The production site could not be fetched from the delivery environment (HTTP 403), so asset availability there is unverified.

Validation: TypeScript/ESLint, web export, and lifecycle harness covering a five-second image load, independent display deadline, reduced motion, missing image, accessibility failures and unmount cleanup. Physical-device visual confirmation is still required.

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_13_2_1_Logo_Loading_Fix.patch &&
git apply ../BMOX_13_2_1_Logo_Loading_Fix.patch &&
npm run check &&
node scripts/test-brand-intro.cjs &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

Test the new Deployment URL in a private browser window before comparing https://bmox.expo.app. If the logo still fails, capture the logo image request's status in browser Network tools and any Console error; changing timers again would not fix a missing/blocked asset.
