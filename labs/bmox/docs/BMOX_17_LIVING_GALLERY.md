# BMOX 17 — The Living Gallery

This update adapts the approved Figma direction to the existing Expo app. It is not a replacement Vite app. Existing account, jobs, application, messaging, marketplace, preparation, employer and administration routes remain in the project.

## Visual changes

- Warm ivory and ink light theme; deep green-black dark theme; controlled burnt-orange accents.
- Existing Manrope and IBM Plex Sans Arabic fonts, untracked Arabic text, stronger type hierarchy, quieter borders and tighter corner radii.
- Six destinations retained. A compact desktop rail and a six-item mobile tab bar replace the heavier navigation treatment.
- Shared account menu includes profile, language, appearance and settings. Notifications remain directly accessible.
- Home exhibits published marketplace projects with horizontal gestures, accessible previous/next controls and project labels. Existing job recommendations and routes remain accessible below.
- Marketplace uses an asymmetric image grid, live search, all existing academic fields and the existing price/format/sort/pagination controls.
- Project detail uses a swipeable gallery, thumbnails, clear specifications and a fixed contact action. The action opens the existing real request flow; it is not a fake demo message.
- Profile includes a Collection section. Only project IDs are saved, separately for each account on the current device. This is not cross-device cloud synchronization. Project visibility continues to be checked by the existing server RPC.
- Existing logo artwork is retained, not recolored or mirrored. Intro is brief, skippable and bounded even if an image fails.

## Production data

No fictional Figma listings are inserted. Images come from existing project preview files. Missing/failed previews show project initials. No university affiliation or catalogue number is invented when the actual marketplace data does not contain it. Existing data, SQL migrations, RLS, staff authorization and service integrations are unchanged.

The brighter orange is used for selected icons and small indicators. Light-mode filled buttons use #C63D19 with white for readable text. Semantic text color combinations passed the included contrast checks. This is not a claim of complete WCAG certification.

## Apply to the source uploaded for this update

Keep your existing project and its local configuration. Extract the delivery archive into Downloads, then run:

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_17_Living_Gallery/BMOX_17_Living_Gallery.patch &&
git apply ../BMOX_17_Living_Gallery/BMOX_17_Living_Gallery.patch &&
npm run check &&
npm run test:design &&
node scripts/test-gallery.cjs &&
node scripts/test-auth-routing.cjs &&
node scripts/test-marketplace.cjs
```

If `git apply --check` reports a conflict, stop and retain the output. Do not force the patch or overwrite a newer project with the source snapshot. No dependency or database migration is required for this update.

Preview:

```bash
cd ~/Downloads/bmox && npx expo start --web --clear
```

Review Home, Projects and Profile in Arabic/English and both appearances. Check project images, Collection after reload, price/field filters, and the request form. Check a real account on your phone before publishing. No live production messages or purchases were made during development.

Publish after reviewing locally:

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

Export must complete before deploy. The same EAS project retains the existing production URL. A generated test build is deliberately not included in this delivery; your local export must use your own existing environment configuration.

## Verification and limits

The update passed lint, generated route types, TypeScript, static web export (51 routes), design contrast/component tests, local collection tests, authentication-routing tests, administrator-access tests, marketplace-domain tests and existing connectivity/reconciliation tests. These automated checks are not a live end-to-end Supabase test.

Browser review details are recorded in QA_RESULTS.md in the delivery. Browser fixtures were isolated from production. Native iOS/Android performance and haptics still require a real device; no measured 60fps guarantee is made.

## Rollback

If no further edits were made to the changed files after applying this patch:

```bash
cd ~/Downloads/bmox &&
git apply -R --check ../BMOX_17_Living_Gallery/BMOX_17_Living_Gallery.patch &&
git apply -R ../BMOX_17_Living_Gallery/BMOX_17_Living_Gallery.patch
```

To restore the previous live UI, export and deploy that restored code. Local collection IDs can remain on the device and do not change backend records.
