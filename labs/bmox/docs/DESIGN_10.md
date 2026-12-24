# BMOX 10 — Editorial design

## Scope

A shared visual system in warm ivory, deep pine and restrained copper. The landing page, authentication layout, candidate home, profile header, settings layout and workspace navigation have been reworked. Shared typography, cards, headers, buttons and theme colors carry the design into the remaining screens.

- Desktop candidate workspace: side navigation at 1100px and above.
- Phone/tablet: bottom navigation with safe-area spacing.
- Responsive landing/authentication and settings columns.
- Arabic copy for new labels, RTL navigation and Arabic line-height handling.
- Light/dark color roles and visible web keyboard focus.
- No new dependencies, routes, database migrations or environment variables.
- Existing Jordan flag intro artwork, authentication, storage and reliability fixes are preserved.

## Before deployment

Apply on top of BMOX 9.1. Do not reapply older patches over this patch.

```sh
npm run check
node scripts/test-reliability.cjs
npx expo start --web --clear
```

Review locally before publishing. Compilation is not a substitute for device checks:

1. At phone width and desktop width: landing, sign-in and sign-up; no horizontal overflow.
2. Arabic and English: titles, buttons and all five navigation destinations.
3. Light/dark themes: readable text, selected tabs and inputs.
4. Candidate: home, discovery, saved searches, matches, messages and profile.
5. Company: workspace, job posting and applicants.
6. Settings: back navigation, appearance, language, privacy and confirmation dialogs. Cancel destructive dialogs during visual testing.
7. Phone: keyboard input, scrolling, bottom safe area and existing flag intro.
8. Profile photo and job/email actions with an authorized test account.

Automated validation in the patch authoring environment uses placeholder configuration for compilation, not real backend integration. Browser preview was blocked in that environment; visual/device acceptance remains necessary.

After acceptance, export fresh web assets and deploy through the existing EAS project. The existing production alias can remain unchanged. A web deployment does not update previously installed Android APKs or iOS builds.

## Rollback

Keep a backup/commit of your current work before applying. Before further edits, `git apply --reverse --check ../BMOX_10_Editorial_Design.patch` can verify whether a reverse patch is safe. Do not force a reverse patch over subsequent changes. No database rollback is needed for this design-only patch.
