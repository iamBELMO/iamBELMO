# Sign-out and public portfolio routing fix

Applies on top of BMOX 13.2 or 13.2.1. Does not change the logo, account data, database policies, project ID or deployment URL.

## Changes

- The root stack explicitly selects `index` as its initial route and lists it before public deep-link destinations. When a protected route is removed after sign-out/session loss, the empty-stack fallback is the landing page rather than `/portfolio`.
- `/portfolio` with no ID or an empty ID redirects to `/` without a database request.
- A malformed or repeated ID shows an invalid-link message with a return button, not the generic server-update error.
- Valid UUID sharing links remain public. Server-side publication/privacy rules are unchanged.
- Rejected portfolio requests clear loading and report the error. Responses after unmount cannot update the screen.

## Apply and validate

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_Logout_Portfolio_Fix.patch &&
git apply ../BMOX_Logout_Portfolio_Fix.patch &&
npm run check &&
node scripts/test-auth-routing.cjs
```

No npm installation or Supabase migration is needed. The display release is unchanged for this narrowly scoped fix.

## Publish

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

Export from your own project with its existing environment configuration; delivery validation used placeholder values and did not connect to production.

## Verification

The automated test executes the installed React Navigation stack router with the actual screen declarations, including protected-route removal after sign-out. It also exercises the actual portfolio component in a mocked hook/RPC harness: missing ID, repeated ID, valid public link, rejected request, unpublished profile and unmount cleanup. ESLint, TypeScript and Expo web export are additional checks, not a substitute for browser/device end-to-end testing.

After publishing, open the new Deployment URL, sign in, visit Settings and sign out. Verify the landing/sign-in flow rather than `/portfolio`. Visit `/portfolio` directly: it should return to the landing page. Test a real published `/portfolio?id=...` link in a private window: public sharing must still work. Browser/device end-to-end validation was not available in the delivery environment.
