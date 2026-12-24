# BMOX 14.0 — workspace & control center

This patch applies on top of BMOX 13.3 Admin Console. It preserves the existing production address, Supabase project and logo intro. No production account, message or database was changed during development.

## Included

- Navy, warm neutral and copper visual palette across shared UI; a new responsive home workspace with applications, calendar and challenges; visible signed-in email and home admin entry.
- Server-owned owner/admin/moderator/verification reviewer/support roles. Owner assigns roles from People → Account controls. Reports moderators can access reports and opportunities; verification reviewers can access companies; support can access error reports and appeals. They cannot read the People list or assign roles.
- Authenticator setup and session verification in the admin console. Sensitive old and new admin RPCs require a server-verified `aal2` session. Read-only access remains available without it.
- Temporary **activity restrictions** for 1–90 days, reasons, restoration, user appeals and staff responses. These pause database writes (including writes through existing RPCs); reading, signing out and appeals stay available. This is deliberately not account deletion or a full login ban. Staff accounts are protected from this action.
- Publication review for new opportunities, incomplete-description and possible-duplicate warnings, approval and return notes. Existing published jobs stay published. Employers see review feedback on their company page and can revise/resubmit. New publication requests are paused until approved; draft jobs remain drafts.
- Content drafts, in-app preview, explicit publishing and revision conflict checks for announcements, service notices and FAQs. Empty title/body can unpublish the visible text. Published announcements appear at Home; services and FAQs appear in Settings. Founder services and the existing Telegram link remain intact.
- Dated analytics: 30-day application cohort and how many reached interview, profiles at least 80% complete, active expired opportunities, seven-day recurring errors and twenty disciplines with the fewest active unexpired roles. These are database counts, not fabricated growth statistics.
- Company following, new-job notifications through existing preferences/outbox, editable team/work-style/benefit descriptions.
- Discipline-based practice challenges, bounded at 10–120 minutes, 14-day submissions, evaluation-only rights, private evidence shared only with the submitting candidate and relevant hiring team. No automated ranking or rejection.
- Interview calendar, future availability shared with hiring teams the candidate applied to, candidate counterproposals, hiring-team accept/decline, timezone-aware ICS export with a 30-minute calendar alarm. Private interview notes are excluded from the calendar RPC.
- Idempotent 24-hour interview reminder queue, integrated with the existing notification email worker. This needs the existing worker/scheduler configured and deployed; it does not send mail merely by installing the patch.

## Install and validate locally

Keep a backup of your current project. From the project directory:

```bash
git apply --check ../BMOX_14_Control_Center.patch
git apply ../BMOX_14_Control_Center.patch
npm run check
npm run test:control
npm run test:admin
npm run test:career
npm run test:studio
node scripts/test-connectivity.cjs
npx supabase db push --dry-run
```

No dependencies were added. The dry run should show four forward migrations:

1. `202610020001_control_center.sql`
2. `202610020002_account_review.sql`
3. `202610020003_opportunity_review.sql`
4. `202610020004_interview_calendar.sql`

Review your database backup/recovery arrangement, then apply the reviewed migrations:

```bash
npx supabase db push
```

Use the current project linked to the app; do not change project references to resolve an error. If a migration fails, retain its exact error and stop before deploying the UI.

## Authenticator setup

Sign in as your existing owner account, open Admin, and confirm the displayed email. Choose Set up authenticator, add the private setup key to your authenticator app as a TOTP account and enter its six-digit code. Existing enrolled TOTP factors are reused. Codes must be verified again when a session is not AAL2.

Do not send the setup key or codes to support. If the authenticator is lost, use your trusted Supabase project administrator recovery process to remove the lost factor after verifying account ownership, then enroll again. The application does not provide a client-side MFA bypass. Keep project-owner account recovery available before enrollment.

## Check with real test accounts before release

- Owner: verify authenticator; assign a scoped role to a separate confirmed test account. Confirm it sees only its permitted sections; direct forbidden RPCs must fail. Revoke it and refresh.
- Company: create an opportunity with Submit for review. Confirm it is not in candidate search. Admin returns it with notes; company revises; admin approves; confirm it appears once and is searchable.
- Candidate: follow a company, then approve a new role for that company. Confirm notification preferences are respected. A live email requires your configured email worker.
- Challenge: company publishes; candidate submits a link. A second unrelated candidate must not see that submission.
- Interview: candidate adds availability and proposes a future time; the relevant employer accepts; export the ICS and check its displayed time in the device calendar.
- Restriction: restrict a disposable non-staff test account, confirm messages/application writes fail, submit an appeal, respond as support, then restore activity. Never use your owner account for this test.
- Test Arabic/English, light/dark, narrow phone layout, keyboard navigation, login/logout and logo intro. Check both account types.

## Publish on the same URL

After the checks pass:

```bash
npx expo export --platform web --clear
npx eas-cli@latest deploy --prod
```

Production stays `https://bmox.expo.app`. Export again before deploying; deployment alone can upload an old `dist`.

If you already configured the notification worker and its scheduler, deploy its update:

```bash
npx supabase functions deploy notification-delivery --no-verify-jwt
```

This function uses its existing `x-worker-secret` authentication and requires `NOTIFICATION_WORKER_SECRET`, `RESEND_API_KEY` and `NOTIFICATION_FROM`. Do not put them in `EXPO_PUBLIC_*`. Keep the scheduler pointed to the function with its secret header. The service-only `queue_interview_reminders()` can also be scheduled by your trusted backend independently of email delivery. No reminder scheduler is created by these migrations.

## Validation and limits

The update was linted, typechecked and web-exported. Automated tests execute the exact new migrations in isolated PostgreSQL/WASM and exercise scoped permissions, AAL2 enforcement, revision conflicts, private evidence, restrictions/appeals, publication gating and interview participant access. Existing admin, auth routing, career, studio and connectivity tests are also retained.

The test database uses fixtures for prior schema; it does not substitute for testing the live deployment with two accounts. No real emails were sent. Browser visual inspection could not be completed because the available browser binary download failed; mobile appearance, MFA enrollment and native calendar sharing still need the device checks above. Queue views cap at the oldest 100 pending items; challenge browsing is paginated. The calendar shows at most 200 interviews. This release refreshes the shared design and main workspace; it does not rebuild every form from scratch.
