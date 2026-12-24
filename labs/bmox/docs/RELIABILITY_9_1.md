# BMOX 9.1 — focused reliability fixes

Applies to the supplied BMOX_Latest_Source archive. No database migration,
dependency change, hosting change, or production deployment is included.

## Changes

- Browser confirmation/action dialogs replace React Native Web's no-op Alert.
  Native Android/iOS retain React Native Alert. Web dialogs use textContent,
  focus the cancel action when present, restore focus, and prevent double action.
- Chat loads the newest 300 messages in chronological order (not the oldest 300).
  Older-message pagination is not included.
- Composer locks while sending/picking attachments, retains text on failure,
  and uses a synchronous guard against duplicate clicks. This does not provide
  server-side exactly-once delivery after an ambiguous network failure.
- Repeated block requests ignore an existing block instead of requiring UPDATE.
- Session restoration rejection no longer leaves initial loading active;
  a late session read does not overwrite a newer auth event.

## Checks

Run `npm run check` and `node scripts/test-reliability.cjs`.
The regression script uses a simulated DOM/query client, not real accounts.
Web export is a compilation check, not a Supabase integration test.

Before production, test a preview on Safari/iPhone and Chrome:

1. Cancel a CV deletion: file and record must remain unchanged.
2. Open report categories, then nested More menu; close without submitting.
3. Block/unblock a consenting test account and verify both sides.
4. Disable networking, send a draft, verify it remains after failure.
5. Restore networking and send once; verify the recipient sees one message.
6. Sign in/out, request password recovery, open a fresh link and reset password.
7. Check conversation attachment upload/download with two test accounts.

Remaining review areas include cross-device PKCE recovery, attachment realtime
updates, older chat pagination, profile loading races, and backend privacy/RLS.
This patch is not a claim that all nine product areas are complete or bug-free.

Build a fresh web export using your configured public environment values before
deploying. Do not publish a build made with placeholder configuration.
