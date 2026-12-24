# BMOX 15.0 — Projects marketplace

Apply this patch to BMOX 14.0 Control Center. The production address, existing logo, accounts, careers, messages and administrative roles remain in place. No live database, account, payment or deployment was changed while preparing this patch.

## What is included

- A Projects tab on phone and desktop, entry points on Home and the employer dashboard, plus Project studio and Requests in Settings/Profile.
- Arabic/English catalogue across the existing fourteen career fields. Literal, normalized Arabic/English search, format and price filters, server pagination and reviewed featured listings. Cards show real seller names, work hours, asking prices in JOD and completed-request feedback.
- Seller drafts with title, description, limitations, tools/materials, price, effort, delivery contents, requirements, support, personal or non-exclusive commercial use, external demo/video links and up to six preview images.
- Team invitations to a confirmed BMOX email. Contributors inspect the draft before approving their contribution. Content changes reset approvals and remove a published listing from discovery until review. An approved contributor withdrawing consent also removes the listing.
- Purchase enquiries for a ready version, customization or similar work. The server snapshots the original listing and keeps the agreed scope, price, delivery period and included revisions separately. One active request per buyer/project; contributors cannot order their own listing.
- A private, request-specific conversation, notifications, seller offers, buyer acceptance, private file delivery, included revisions, buyer confirmation, disputes and feedback after completed requests.
- Marketplace moderation for platform owners, admins and moderators. Sensitive decisions require an AAL2 session, current revision and recorded reason. Review pending listings, return for changes, hide/release, feature/unfeature, review reports and resolve disputes. Administrative access to a disputed conversation ends when the dispute closes. Existing platform audit records store decisions.
- Real administrative counts: published/pending projects, requests in the last seven days, completed requests and unresolved disputes. These are NOT revenue or payment statistics.

## First-release boundaries

This is an enquiry, agreement and delivery workspace. There is **no checkout, escrow, card processing, payment verification, automatic payout, platform commission, refund processing or revenue split**. Do not advertise it as payment protection or ask users to enter card details. A future supported payment-provider integration needs server-verified webhooks and separate settlement/refund handling. Request completion verifies a collaboration, not that money changed hands.

The responsible seller and team agree on compensation outside this feature. Exclusive ownership transfers and automated team payouts are not offered. Personal learning and non-exclusive commercial use are the available listing choices. Academic work remains attributed to its creators; listings are for legitimate learning and development, not submission as another person's original work.

A BMOX login is required to browse. This release does not add anonymous shop pages, automated technical certification, AI project scoring, a shopping cart or automatic video hosting. The existing discipline taxonomy is used; no separate taxonomy editor is introduced. Catalogue views/video plays are not tracked. Market conversations refresh when reopened or when Refresh is pressed; the existing job messaging remains unchanged.

## Storage and limits

The migration creates two **private** buckets:

- `market-previews`: JPG, PNG, WebP; 5 MiB per image; up to 6 attached per listing. Save the initial draft before uploading, then Save draft again to attach images. The first image is the cover. Review does not grant ownership or technical-certification badges.
- `market-deliveries`: ZIP, PDF, TXT, JPG, PNG, WebP; 25 MiB per file; up to 10 per delivery. Only the seller of an accepted request uploads. Buyers cannot read staged files until the seller submits delivery. Administration may inspect attached delivery files only while handling a dispute.

File paths include the owning seller and relevant project/request. Authenticated storage policies validate both. Existing objects cannot be overwritten. Signed download links expire after 120 seconds; already issued links can remain usable until then. Copies a recipient downloaded cannot be recalled. Files are provided by sellers; no antivirus scanning is claimed. Unattached uploads can remain after an abandoned form: operators should periodically review storage usage and remove genuinely unreferenced objects through the Storage API, never by deleting `storage.objects` rows directly.

Source files are uploaded to a particular order at delivery time; they are never part of the public catalogue. Drafts are saved to Supabase explicitly. Unsaved form text stays on a failed submit, but is not guaranteed after closing/reloading the page.

## Install

Save `BMOX_15_Projects_Marketplace.patch` in Downloads, then:

```bash
cd ~/Downloads/bmox &&
git apply --check ../BMOX_15_Projects_Marketplace.patch &&
git apply ../BMOX_15_Projects_Marketplace.patch &&
npm run check &&
npm run test:market &&
npm run test:admin &&
npm run test:career &&
npm run test:studio &&
npx supabase db push --dry-run
```

No dependencies were added. The expected new migration is:

`202610020005_project_marketplace.sql`

Apply it to the same Supabase project as the app:

```bash
npx supabase db push
```

If it fails, keep the exact error and stop before publishing the new UI. Do not use migration repair, change project references or disable RLS to bypass an error. The migration is transactional. Existing content is not seeded with example listings or fabricated sales.

## Test with separate accounts before public release

Start locally with `npx expo start --web --clear` and use separate browser profiles for a confirmed seller, confirmed buyer and your admin account. Use a fourth confirmed account for the contributor check if needed.

1. Seller: Projects → My studio → New project. Choose a field; add description (80+ characters), summary (20+), deliverables (20+), price, work hours, support/requirements and rights confirmation. Save draft, upload one preview, and save again. Confirm a separate buyer cannot see the draft.
2. Team: add a collaborator's confirmed email and contribution. They open My studio, inspect the project and approve. Attempting review submission with an unapproved contributor must fail. Agree on team compensation directly before listing.
3. Seller: Submit for review. Admin: Admin → Project marketplace administration, verify authenticator, inspect the project and approve. The buyer should see exactly one listing with the correct preview. Editing the listing must remove it until reviewed again.
4. Buyer: request ready/custom/similar work. Seller: Requests → open request → Send an offer with price, days, included revisions and exact scope. Buyer inspects and accepts. This does not collect a payment.
5. Seller: upload a test ZIP/PDF under Submit delivery, then confirm the handover. The buyer must not read a staged file before submission; unrelated accounts must not read it after submission. Do not use sensitive personal data in the test files.
6. Buyer: read the files, request an included revision if applicable, and confirm receipt. Only this buyer can leave one completed-request review. Neither seller nor a third account can manufacture that review.
7. Start another test request and open a dispute after acceptance. Admin inspects it, records a reason and closes it. Completing without a delivery must fail. Decisions must appear in the existing audit log; no refund/payment should be claimed.
8. Test Arabic/English, light/dark and a narrow phone viewport. Check image selection, long titles, numeric entry, keyboard access, navigation, login/logout and owner MFA. Confirm the employer dashboard can open the market too.
9. Interrupt connectivity while sending a message/request and retry with unchanged content. There should be one stored message/request. Changed content must not overwrite a committed retry identity. Refresh before repeating a stale offer/approval action.

New routes: `/marketplace`, `/market/studio`, `/market/edit`, `/market/project?id=…`, `/market/requests`, `/market/order?id=…`, `/market/admin`.

## Publish after checking

```bash
cd ~/Downloads/bmox &&
npx expo export --platform web --clear &&
npx eas-cli@latest deploy --prod
```

The production address remains `https://bmox.expo.app`. Always export first so deployment does not upload an older `dist`. The placeholder-config export used in development is not included in this patch and must not be deployed. No new Edge Function or mail provider is needed for the in-app market notifications. Email delivery still depends on the existing configured worker and preferences; this patch does not configure outbound email.

## Validation performed

ESLint, TypeScript, a complete static web export (51 routes), existing admin/auth, career, studio and connectivity suites passed. The new test suite executes the exact market migration after the exact administrative/control migrations in an isolated PostgreSQL/WASM fixture. It verifies actor isolation, team consent, Arabic/literal search and pagination, revision conflicts, AAL2 moderation, private preview/delivery policies, request/message retry identity, locked quotes, delivery/revision permissions, completed-request reviews, reports/disputes, scoped admin access and account restrictions.

Browser visual verification could not run because the browser download returned an invalid archive. Static export is not a substitute for device testing or live Supabase Storage uploads. Real-account flows, actual uploads, email behavior and mobile appearance still need the above acceptance check. No real emails or payment transactions were sent during development.
