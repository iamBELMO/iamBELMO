# BMOX Architecture

## Current milestone

The repository contains a cross-platform Expo application with protected candidate and company
workspaces. Supabase persists profiles, location preferences, specializations, CV metadata, work
history, projects, companies, jobs, saved jobs, applications, alerts, conversations, and messages.
Private CV binaries live in a policy-protected Storage bucket. Realtime distributes new messages.

## Target system

```text
Candidate mobile/web ─┐
                      ├─ Supabase Auth + PostgreSQL + private Storage
Employer mobile/web ──┘                 │
                                        ├─ Realtime messages + notifications
                                        ├─ deterministic location/specialization ranker
                                        └─ authenticated Career Concierge Edge Function
                                                        │
                                                        └─ OpenAI Responses API (server secret)
```

## Mobile application

- Expo and React Native provide Android, iOS, and web builds.
- Expo Router owns navigation.
- TypeScript models are centralized in `src/types`.
- UI tokens are centralized in `src/constants/theme.ts`.
- Theme and content-language preferences are device-persisted.
- Supabase access is isolated in provider and library modules rather than embedded in visual components.

## Data layer

Supabase is the initial platform for:

- Email and OAuth authentication
- PostgreSQL records
- Row Level Security
- Project media and evidence storage
- Realtime application-stage updates
- Realtime messaging and database-triggered job alerts
- Authenticated Edge Functions for optional AI search/translation

The schema separates public profile data from account identity and makes candidate, company, and admin authorization explicit.

## Matching design

The current client ranker uses specialization, selected Jordan location, distance radius, remote
mode, and relocation preference. The production score should evolve into a hybrid, versioned model:

1. Eligibility filters remove impossible matches.
2. Structured scoring evaluates required and preferred skills.
3. Project similarity compares job outcomes to candidate evidence.
4. Preference scoring checks location, work mode, availability, and salary range.
5. Evidence confidence reduces the impact of unverified claims.
6. An explanation layer reports contributions, gaps, and uncertainty.

Every stored score includes a model version and component scores so an employer or candidate can understand how it was produced.

## Security principles

- Enforce authorization in PostgreSQL Row Level Security, not only in UI code.
- Never place service-role keys in the mobile application.
- Never place AI provider keys in the mobile application; they belong in Edge Function secrets.
- Use signed URLs for private evidence.
- Keep candidate contact information private until consent is given.
- Record company verification and moderation events.
- Minimize personal data and provide access, correction, objection, and deletion flows.
- Do not use gender, religion, health, family status, photos, or similar sensitive traits as ranking features.

## Scaling path

The first version can safely use Supabase directly for most product actions. As usage grows, high-cost matching, media processing, and notifications move to queued backend workers while PostgreSQL remains the system of record.
