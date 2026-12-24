// Deploy with JWT verification disabled ONLY for this function: it validates a separate scheduler secret.
// No client can supply recipients, bodies, or arbitrary destinations.
import { createClient } from "npm:@supabase/supabase-js@2.112.3";
Deno.serve(async (request: Request) => {
  const secret = Deno.env.get("NOTIFICATION_WORKER_SECRET");
  if (request.method !== "POST")
    return new Response("Method not allowed", { status: 405 });
  if (!secret || request.headers.get("x-worker-secret") !== secret)
    return new Response("Unauthorized", { status: 401 });
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("NOTIFICATION_FROM");
  if (!key || !from)
    return new Response("Email delivery is not configured", { status: 503 });
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
  const { error: reminderError } = await db.rpc("queue_interview_reminders");
  if (reminderError) return new Response("Unable to queue interview reminders", { status: 500 });
  const { data, error } = await db.rpc("claim_notification_emails");
  if (error)
    return new Response("Unable to claim notifications", { status: 500 });
  let sent = 0,
    failed = 0;
  for (const delivery of data ?? []) {
    try {
      // Re-check opt-out immediately before sending, including pending batches.
      const { data: row, error: readError } = await db
        .from("email_deliveries")
        .select("user_id")
        .eq("id", delivery.delivery_id)
        .single();
      if (readError) throw new Error("read");
      const { data: pref, error: prefError } = await db
        .from("notification_preferences")
        .select("email_mode")
        .eq("user_id", row.user_id)
        .single();
      if (prefError) throw new Error("preferences");
      if (pref.email_mode === "off") continue;
      // Keep payload stable across retries and exclude private message / interview content.
      const count = Array.isArray(delivery.items) ? delivery.items.length : 0;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `bmox-notifications-${delivery.delivery_id}`,
        },
        body: JSON.stringify({
          from,
          to: [delivery.recipient],
          subject: "BMOX · Your updates / تحديثاتك",
          text: `You have ${count} new BMOX updates.\nلديك ${count} تحديثات جديدة في BMOX.\n\nhttps://bmox.expo.app/notifications\n\nManage or disable email / إدارة أو إيقاف البريد:\nhttps://bmox.expo.app/career-workspace`,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`provider_${response.status}`);
      const { error: markError } = await db
        .from("email_deliveries")
        .update({ sent_at: new Date().toISOString(), last_error: null })
        .eq("id", delivery.delivery_id);
      if (markError) throw new Error("record");
      sent++;
    } catch {
      failed++;
      await db
        .from("email_deliveries")
        .update({
          last_error:
            "Delivery incomplete; retry with the same idempotency key.",
        })
        .eq("id", delivery.delivery_id);
    }
  }
  return Response.json({ sent, failed });
});
