const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const vm = require("node:vm");
(async () => {
  let handler;
  let sends = 0;
  let marked = 0;
  let mode = "instant";
  const env = new Map([
    ["NOTIFICATION_WORKER_SECRET", "test-secret"],
    ["RESEND_API_KEY", "test-api"],
    ["NOTIFICATION_FROM", "test@example.test"],
  ]);
  let lastKey = "";
  const db = {
    rpc: async () => ({
      data: [
        {
          delivery_id: "stable-id",
          recipient: "a@example.test",
          items: [{ title: "Update" }],
        },
      ],
      error: null,
    }),
    from: (table) => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data:
              table === "email_deliveries"
                ? { user_id: "owner" }
                : { email_mode: mode },
            error: null,
          }),
        }),
      }),
      update: () => ({
        eq: async () => {
          marked++;
          return { error: null };
        },
      }),
    }),
  };
  const code = ts.transpileModule(
    fs.readFileSync(
      "supabase/functions/notification-delivery/index.ts",
      "utf8",
    ),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  vm.runInNewContext(code, {
    exports: {},
    require: () => ({ createClient: () => db }),
    Deno: { env: { get: (k) => env.get(k) }, serve: (fn) => (handler = fn) },
    Response,
    AbortSignal,
    fetch: async (url, opts) => {
      assert.equal(url, "https://api.resend.com/emails");
      lastKey = opts.headers["Idempotency-Key"];
      sends++;
      return new Response("{}", { status: 200 });
    },
  });
  const req = (secret) =>
    new Request("https://example.test", {
      method: "POST",
      headers: { "x-worker-secret": secret },
    });
  assert.equal((await handler(req("wrong"))).status, 401);
  assert.equal(sends, 0);
  env.delete("RESEND_API_KEY");
  assert.equal((await handler(req("test-secret"))).status, 503);
  env.set("RESEND_API_KEY", "test-api");
  assert.equal((await handler(req("test-secret"))).status, 200);
  assert.equal(sends, 1);
  assert.equal(marked, 1);
  assert.equal(lastKey, "bmox-notifications-stable-id");
  mode = "off";
  await handler(req("test-secret"));
  assert.equal(sends, 1);
  console.log(
    "PASS email worker: scheduler authentication, disabled configuration, fixed retry key, success recording, recipient opt-out. No real email sent.",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
