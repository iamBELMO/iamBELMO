# BMOX 12 — Career workspace

This patch targets BMOX 11.1 including the all-disciplines update. Production remains https://bmox.expo.app. It does not deploy itself or send emails during installation.

## What is included

1. **Discipline records:** field-specific examples across all 14 fields; training, certificates, practice, publications and achievements. Records are self-reported, not credential verification. Hiring teams can read records for their applicants only.
2. **Student opportunities:** university training, paid training, graduate and student pathways, part-time and explicit no-experience filters. Existing opportunities retain an unspecified experience requirement until edited. Paid training requires a positive advertised minimum salary. Creation and required skills are one database transaction.
3. **Application tracking:** candidate timeline and stage filters; company stage controls; interview acceptance/decline. Earlier applications get their current stage as a baseline, not invented historical events. Hiring notes remain private.
4. **Explainable matching:** discipline, location/remote and missing listed skills, with missing profile information identified. These explanations do not automatically reject anyone or validate professional licensing.
5. **Company trust:** company pages, evidence submission, operator-reviewed badges and opportunity reports. A company cannot approve its own verification. See operator procedure below.
6. **Opportunity conversations:** job context inside a conversation, interview navigation and responses; existing attachment and idempotent retry support preserved.
7. **Notification controls:** job/application/message categories, off/immediate/daily email. Email is OFF by default and requires the separate worker setup below. In-app notifications work independently.
8. **Resume and portfolio:** Arabic/English print-ready resumes; browser Save as PDF and native print/share. Explicit selection and publication of a public snapshot, revocable public link. Email, private CV files and interview notes are not published. Republishing is required to update the snapshot. Downloaded copies cannot be revoked.
9. **Reliability:** per-user/per-job local application drafts, existing safe network recovery, deferred search input, local request timing/error metrics and isolated regression tests. Drafts are local to that browser/device, not cross-device backups. Metrics cover the last 100 transport attempts in the current session; they are not central monitoring or a claim of improved measured production latency.

## Install and validate

After applying the patch:

```sh
npm ci
npm run check
npm run test:career
node scripts/test-reliability.cjs
node scripts/test-academic.cjs
node scripts/test-connectivity.cjs
npx supabase db push --dry-run
```

Expected new migration: `202609180001_career_workspace.sql`. Review the dry-run, then apply:

```sh
npx supabase db push
npx expo start --web --clear
```

The route-type generation script runs before TypeScript checks, avoiding stale generated routes after adding pages. It targets the installed Expo SDK 54 / Router 6 toolchain.

## Signed-in acceptance checks before production

Use two candidate accounts and a company manager account in separate browser profiles. Do not send messages to real users as tests.

- Confirm signup, email confirmation, sign-in, password reset and Arabic/English navigation still work.
- Add records under nursing, education and engineering. Reload and verify persistence. Another candidate must not access those private records.
- Create a university-training role and a paid role with requirements; check filters, city, discipline and no-experience behavior. A non-manager must not create company jobs.
- Draft an application, reload/offline/restore, then submit once. Verify one application and cleared draft.
- Move an application through review/interview/decision; candidate history should update. Schedule an interview in Jordan time and accept/decline from the candidate account. Employer notes must not appear to the candidate.
- Open job-linked chat from each account. Send/reply using those test accounts, attach a permitted file, interrupt connection and retry. Verify no duplicate message.
- Publish a deliberately non-sensitive portfolio, open its link signed out, change selections and republish, disable it and reload signed out. Test Arabic PDF with a long name and multiple pages in the browser print preview.
- Toggle notification categories; new opted-out events should not appear. Test email only after configuring the worker, using addresses you own.
- Request company verification. Verify there is no badge before operator review; test approve/reject with the operator procedure. Submit one opportunity report and inspect it as an operator.
- Check phone portrait layouts, large text, keyboard visibility, dark/light themes and Connection check.

## Email worker setup (required for email delivery)

Use a Resend account and a sending domain that you own and have verified there. You cannot verify the shared `expo.app` domain as your own. No provider credentials are shipped in this patch.

In Supabase **Edge Functions > Secrets**, configure:

- `RESEND_API_KEY`: provider API key.
- `NOTIFICATION_FROM`: an approved sender such as `BMOX <updates@YOUR_VERIFIED_DOMAIN>`.
- `NOTIFICATION_WORKER_SECRET`: a long random private secret used only by the scheduler.

Do not use `EXPO_PUBLIC_` for these secrets and do not put them in client source. Supabase supplies the function's server-side URL/service-role environment.

Deploy only this function with its scheduler-secret authentication:

```sh
npx supabase functions deploy notification-delivery --no-verify-jwt
```

The function rejects requests without the exact `x-worker-secret`. Disabling JWT verification here does not mean anonymous requests are authorized, and should not be copied to other functions.

Enable `pg_cron` and `pg_net` in Supabase. Store two Vault secrets using the dashboard: `bmox_project_url` (your Supabase project URL, not the Expo URL) and `bmox_notification_worker` (the same worker secret). Then schedule in SQL Editor:

```sql
select cron.schedule(
  'bmox-notification-delivery',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets
            where name = 'bmox_project_url') || '/functions/v1/notification-delivery',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-worker-secret', (select decrypted_secret from vault.decrypted_secrets
                         where name = 'bmox_notification_worker')
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Run this schedule creation once. Check `cron.job` before creating it again. To stop delivery: `select cron.unschedule('bmox-notification-delivery');`.

Immediate means the next scheduled worker run, subject to backlog/provider availability; daily means after the next midnight in Jordan. Only confirmed email addresses qualify. Emails contain an update count and a BMOX link, not message bodies or interview notes. The worker uses leases and a stable provider idempotency key; retries expire before the provider's 24-hour deduplication window. Failed/expired deliveries require operator investigation, not unlimited automatic replay. Inspect `email_deliveries` and Edge Function logs; do not expose these tables to clients. Provider quotas and billing are separate.

Validate with an opted-in test account, one event, and the provider delivery log. Confirm the second worker run does not duplicate delivery and opt-out prevents subsequent mail. No live email was sent while developing this patch.

References: [Supabase scheduling](https://supabase.com/docs/guides/functions/schedule-functions), [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

## Company verification and reports: operator procedure

An authorized operator must independently review the registration reference and official website and record their evidence. A submitted URL is not proof of ownership or legitimacy by itself. No automated registry integration is claimed.

On a trusted operator machine, provide `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` through a private environment, never a public client variable. Then:

```sh
node scripts/review-company.cjs list
node scripts/review-company.cjs approve COMPANY_UUID "Evidence reviewed and reference recorded"
# Or, after review:
node scripts/review-company.cjs reject COMPANY_UUID "Reason for rejection"
```

Replace the UUID and note with the actual reviewed company and evidence. Notes are visible to that company's managers; do not put private documents/secrets in them. The service-only RPC records the decision and updates the badge. A rejected request remains available for operator re-review; there is no self-service resubmission in this release.

Review `opportunity_reports` in the trusted Supabase dashboard and investigate before moderating the corresponding job. Reporting does not automatically remove a listing. There is no separate staff admin web dashboard in this patch.

## Publish on the same URL

Once the migration and signed-in acceptance checks pass:

```sh
npx expo export --platform web --clear && npx eas-cli@latest deploy --prod
```

Use the existing EAS project; the production URL remains https://bmox.expo.app. This web deployment does not update previously installed native builds. Native PDF support adds `expo-print` and `expo-sharing`, so create a fresh Android/iOS build before testing that functionality in a standalone app.

## Validation performed / limits

Passed lint, generated route types, TypeScript, existing academic/connectivity/reliability suites, new draft/resume/matching tests, isolated PostgreSQL tests of this migration's permissions and transactions, and mocked email-worker tests. Web, Android and iOS bundles exported successfully using placeholder build configuration.

Database tests use PGlite with a representative baseline fixture; they are not tests against your live Supabase database. Worker tests mock the provider and do not establish real deliverability. The remote browser could not access the local preview (`ERR_BLOCKED_BY_CLIENT`), so visual mobile acceptance, browser PDF pagination, native-device printing and live multi-account flows remain the checks above. No production deployment, company approval, live database mutation or email sending was performed by the assistant.
