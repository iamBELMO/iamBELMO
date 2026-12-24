# BMOX

[All projects](../) · [Web app](https://bmox.expo.app/)

Source snapshot from milestone 17. Configure your own Expo and Supabase projects. The admin migration uses `owner@example.invalid` as a placeholder. Replace it with a verified account you control before running the migration in a fresh environment. Never run this snapshot against a live database.


**Belmo Opportunity Exchange** — a proof-first talent platform for Jordan.

BMOX helps graduates turn projects into verifiable professional evidence and helps companies discover relevant talent through transparent, explainable matching.

> Prove your skills. Get discovered.

## What is included

The current product milestone is a connected Expo and Supabase platform with:

- A restrained, professional design system for mobile and web
- A four-step candidate onboarding and profile-editing experience
- Real candidate and company email authentication
- Persistent mobile sessions with protected application routes
- Jordan location-aware job ranking with configurable distance and relocation preferences
- Hierarchical career fields and specializations in English and Arabic
- Private PDF/DOC/DOCX CV upload through Supabase Storage
- Structured work experience and proof-backed project portfolio
- Real company onboarding and role publishing
- Saved jobs, applications, instant matching alerts, and notifications
- Realtime candidate/company and member messaging
- BMOX Career Concierge for natural-language job search
- On-demand English-to-Arabic job translation
- System, light, and dark appearance modes
- A reduced-motion-aware BMOX launch animation
- Career-readiness dashboard
- Searchable and filterable opportunity marketplace
- Explainable match scores
- Detailed job pages and application interaction
- Proof-based candidate profile
- Verified project portfolio cards
- Employer talent discovery by field and specialization
- Branded BMOX icon and splash artwork
- Initial Supabase/PostgreSQL data model

Local preview opportunities remain available so the experience never opens empty. Jobs published by
registered companies, applications, private CVs, projects, alerts, conversations, and notifications
are connected to Supabase.

## Technology

- Expo SDK 54 (compatible with the current App Store and Play Store builds of Expo Go)
- React Native 0.81
- React 19.1
- Expo Router
- TypeScript
- Supabase Auth, PostgreSQL, and Row Level Security
- Supabase Storage, Realtime, and Edge Functions
- OpenAI Responses API from a server-side Edge Function (optional enhancement)

## Run on Linux

Requirements:

- Node.js 20.19 or newer
- npm
- VS Code
- The latest Expo Go on an iPhone or Android phone, or Android Studio for an emulator

Install and run:

```bash
npm install
npx expo start
```

Create `.env.local` before starting the app:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-public-publishable-key
```

Run the SQL migrations in timestamp order from `supabase/migrations`. Existing Milestone 3 projects
only need to run `202608230002_global_platform_foundation.sql` in the Supabase SQL Editor.

For confirmation links that return to the app, add `bmox://**` and `exp://**` under Supabase
Authentication → URL Configuration → Redirect URLs. The first is used by installed builds and the
second supports local Expo Go testing.

Keep the phone and computer on the same Wi-Fi network. On iPhone, scan the QR code
with the Camera app and open the link in Expo Go. On Android, scan it from Expo Go.

To start an Android emulator instead:

```bash
npm run android
```

Run the web version:

```bash
npm run web
```

## Quality checks

```bash
npm run check
CI=1 npx expo export --platform web
```

## Optional AI deployment

The app includes safe local job filtering even before the AI function is deployed. To enable
natural-language explanations and job translation, deploy the authenticated server function:

```bash
supabase functions deploy career-concierge
supabase secrets set OPENAI_API_KEY=YOUR_SERVER_SIDE_KEY
supabase secrets set OPENAI_MODEL=gpt-5.6-luna
```

Never put an OpenAI secret in `.env.local` or an `EXPO_PUBLIC_` variable.

## Project map

```text
src/app/                 Expo Router screens
src/components/          Reusable product UI
src/constants/           Brand and design tokens
src/data/                Demo content
src/types/               Shared TypeScript models
assets/brand/            Editable BMOX vector artwork
docs/                    Product and architecture decisions
supabase/migrations/     Initial production data model
```

## Production launch gates

Before public release, add identity/company verification operations, moderation and reporting,
account deletion/data export, push-notification delivery, abuse-rate limits, analytics consent,
Arabic interface localization, and a measured ranking/bias evaluation pipeline.

## Product rules

- Proof is more important than self-reported claims.
- Match scores must always be explainable.
- Protected or sensitive personal traits must never drive ranking.
- Candidates control profile visibility and applications.
- Private data is private by default.
- Jordan is the launch market; the data model is ready for regional expansion.
