# BMOX 13 — Preparation Studio

Built against the supplied `BMOX_Source_Current.tar.gz` (BMOX 12). This update adds a candidate preparation workflow and preserves the existing Expo project and production URL.

## What is included

- A preparation button on each opportunity. Its plan uses the published role and compares explicitly listed skills with the candidate's profile. It does not decide eligibility, rank people or reject applications.
- A bilingual general studio, accessible from Home and Career Workspace.
- Four fictional practice missions: a cross-discipline service-improvement brief, a cash-ledger exercise, a marketing campaign and an inclusive lesson plan. Switching missions preserves each solution. This is a starter catalogue, not a dedicated simulation for every university discipline.
- Five interview prompts using the role/company context, plus private written answers and reflections. This is guided rehearsal with self-review, not an AI interviewer or automatic grading. No audio is captured, no AI API is called and there is no new paid service dependency.
- A Home card to resume the latest saved workspace, view the next scheduled/non-declined interview in Jordan time, and open Applications.
- An explicit preview/confirmation flow to add the first 2,000 characters of a practice solution to the professional record. The record is marked as a self-reviewed simulation. Interview answers and reflections are excluded.

## Storage and privacy

`preparation_workspaces` is stored in your existing Supabase database. Candidate accounts can read and delete only their own rows through RLS. Writes use an authenticated RPC with a version check; stale browser tabs cannot silently replace newer work. Sharing also checks the version so it cannot share a different cloud solution from the one previewed.

Editing keeps a bounded device draft under a user-and-workspace-specific key. **Save now** saves it to the account. Device drafts are local storage, not an encrypted vault; do not enter sensitive patient/client information. If local storage fails, the editor shows a warning. The studio needs an initial successful load; this is draft recovery, not a fully offline application.

Opening a page with a different local draft asks whether to restore it or keep the account version. On a version conflict, reopen the page and review that choice before saving. A deleted workspace cascades with its candidate account. The page also provides explicit workspace deletion. Shared professional records are independent snapshots and must be removed from the professional record separately.

Sharing the same mission again returns its existing record; it does not silently update it. Remove that professional record before sharing a replacement. Existing BMOX 12 visibility rules apply: hiring teams to which the candidate applied may see professional records; a public portfolio requires the separate existing publication action. No new data is automatically added to the public portfolio.

## Install and validate

Keep a copy/commit of your current local work before applying. Put the patch in `~/Downloads`, then:

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_13_Preparation_Studio.patch &&
git apply ../BMOX_13_Preparation_Studio.patch &&
npm ci &&
npm run check &&
npm run test:studio &&
npm run test:career &&
node scripts/test-connectivity.cjs &&
npx supabase db push --dry-run
```

Expected new migration: `202609260001_preparation_studio.sql`. It adds one private table and two functions; it does not replace existing user/application/message data. It depends on the earlier BMOX 12 career-workspace migration.

After reviewing the dry run, apply the database change **before publishing the app**:

```bash
cd ~/Downloads/bmox && npx supabase db push
```

## Acceptance checks on your project

Run `npx expo start --web --clear`, then use test accounts and fictional text:

1. Candidate A: open a job → Prepare for this opportunity. Check the role text and any missing-profile-skill prompts; existing application and message actions should still work.
2. In Lab, write a solution, switch missions and return. Both solutions should persist. Save, leave, reopen and confirm the saved work.
3. Edit without saving, reload and restore the device draft. In two tabs, save in the first, then try saving the older version in the second. The second must show a conflict and retain its device draft for review.
4. Add a private interview answer/reflection, then share the saved lab solution after reviewing the preview and field. The professional record should contain only the solution snippet and simulation label. A second click must not create a duplicate.
5. Candidate B and a company account must not see Candidate A's studio records. Test existing candidate/company messaging and searching with these separate accounts.
6. Delete the studio workspace using its confirmation. Reload: the workspace should be empty. Previously shared professional records should remain until separately removed.
7. Check Arabic/English, light/dark themes, keyboard use and text wrapping on iPhone and Android. Verify the Home card and interview time.

These manual checks have not been run against your live Supabase project. A local browser preview in the implementation environment was blocked with `ERR_BLOCKED_BY_CLIENT`; no visual or device acceptance is claimed.

## Deployment

Once the checks pass, export using your existing production Supabase environment and deploy to the same project:

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

The production URL remains `https://bmox.expo.app`. This publishes the web app; installed native apps need your normal native build/update process. No production deployment, live database mutation or email was performed while preparing this patch.

## Validation performed

- ESLint and TypeScript.
- Studio tests: mission preservation, bounded parsing, account/scope-separated drafts, normalized skill gaps and bilingual role context.
- SQL tests executing this exact migration in PGlite: private reads/deletes, denied direct writes, candidate requirement, invalid scope/document limits, stale-save conflicts, stale-preview refusal, idempotent sharing and exclusion of private answers.
- Existing career/database/email-worker, academic, connectivity and reliability suites.
- Expo production exports for web, Android and iOS using placeholder build-only configuration. These prove bundling, not login or live network behavior.

## Dependency review — 26 September 2026

The audit of the supplied lockfile reported 19 findings (16 moderate, 3 high). Compatible dependency updates and a same-major `postcss` override to `8.5.28` reduce the audit to **16 findings: 15 moderate and 1 high**, with no critical findings. Expo remains SDK 54; its resolved patch version is 54.0.37.

The remaining high finding is `image-size@1.2.1`, reached through Metro's asset/build pipeline. Its patched major version changes the file-path API used by the installed Metro, so this patch does not force that incompatible substitution. Moderate findings remain in the Expo/tooling dependency chain, including `decode-uri-component` and `uuid`. Audit counts include affected dependent packages and are not a count of distinct exploitable app bugs. They can change as advisories update.

This is not a clean security audit or a declaration that the remaining findings are harmless. Address the remaining toolchain advisories in a separately tested Expo/Metro upgrade. Do not run `npm audit fix --force` blindly on this project. Re-run `npm audit` when installing for current details.

## If rollout has a problem

Keep the previous hosting deployment available and restore that known-good deployment if the new UI fails. The migration is additive; do not drop the new table to roll back the UI because that would delete practice data. Keep drafts/saved work while investigating and report the exact error without sharing credentials or private answers.
