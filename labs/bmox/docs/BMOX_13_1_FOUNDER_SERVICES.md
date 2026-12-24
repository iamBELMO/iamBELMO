# BMOX 13.1 — BELMO LABS

Apply after the BMOX 13 Preparation Studio patch.

## Changes

- Optional founder-services card on the public landing page and the signed-in Home page after its shortcuts.
- Public `/founder-services` page in Arabic and English: websites, applications, AI and automation; no invented prices, client testimonials or delivery guarantees.
- A persistent Settings link for all account types.
- Telegram contact opens exactly `https://t.me/iamBELMO`, supplied by Mohammad. It does not send a message, subscribe anyone, attach profile information or require joining Telegram to use BMOX. The account/channel type was not independently verified, so the button says “Contact”, not “Subscribe”.
- Link-opening failure displays a selectable URL for manual copying.
- Settings now displays **BMOX 13.1**, using `src/constants/brand.ts` as the shared display-release source. This is a product milestone label, not a change to native store build numbers.

No database migration, additional package, paid API, analytics collection or authentication change is included.

## Apply

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_13_1_BELMO_Services.patch &&
git apply ../BMOX_13_1_BELMO_Services.patch &&
npm run check
```

## Preview and publish

Run `npx expo start --web --clear`. Check the card on the landing page and Home, open the services page, switch languages, and check the mobile layout. Click Contact to confirm that the supplied Telegram destination is yours. No message needs to be sent.

After review, publish using your existing environment:

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

The project and production URL remain unchanged: `https://bmox.expo.app`.

ESLint, TypeScript and the web production export were checked with build-only placeholder environment values. Interactive browser/device acceptance and opening Telegram from a phone remain user-side checks; the implementation environment's local browser preview is blocked. No deployment was performed while preparing this patch. Existing dependency audit findings from BMOX 13 are unchanged.
