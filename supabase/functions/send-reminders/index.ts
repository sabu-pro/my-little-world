import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

type Reminder = {
  id: string;
  user_id: string;
  task_id: string;
  title: string;
  due_at: string | null;
};

type Subscription = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

type Summary = {
  id: string;
  user_id: string;
  kind: "morning" | "evening";
  local_date: string;
};

function sameSecret(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function deliverToUser(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  deliveryId: string,
  kind: "reminder" | "summary",
  payload: { title: string; body: string; tag: string; url: string },
) {
  const receiptTable = kind === "reminder" ? "push_delivery_receipts" : "summary_delivery_receipts";
  const idColumn = kind === "reminder" ? "reminder_id" : "summary_id";
  const { data: subscriptions, error: subscriptionsError } = await supabase
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth")
    .eq("user_id", userId);
  if (subscriptionsError) return subscriptionsError.message;
  if (!subscriptions?.length) return "No active push subscriptions";

  let deliveryError: string | null = null;
  for (const subscription of subscriptions as Subscription[]) {
    const { data: receipt, error: receiptError } = await supabase
      .from(receiptTable)
      .select("status,attempts")
      .eq(idColumn, deliveryId)
      .eq("subscription_id", subscription.id)
      .maybeSingle();
    if (receiptError) return "Could not check previous push delivery";
    if (receipt?.status === "sent") continue;

    const { error: saveError } = await supabase.from(receiptTable).upsert({
      [idColumn]: deliveryId,
      subscription_id: subscription.id,
      user_id: userId,
      status: "sending",
      attempts: (receipt?.attempts ?? 0) + 1,
      last_error: null,
    }, { onConflict: `${idColumn},subscription_id` });
    if (saveError) return "Could not save push delivery state";

    try {
      await webpush.sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      }, JSON.stringify(payload));
      const { error: receiptUpdateError } = await supabase.from(receiptTable)
        .update({ status: "sent", delivered_at: new Date().toISOString(), last_error: null })
        .eq(idColumn, deliveryId).eq("subscription_id", subscription.id);
      if (receiptUpdateError) {
        console.error("Could not save successful push state:", receiptUpdateError.message);
        deliveryError = "Could not save successful push state";
      }
    } catch (error) {
      const statusCode = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : 0;
      if (statusCode === 404 || statusCode === 410) {
        const { error: deleteError } = await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
        if (deleteError) deliveryError = "Could not remove expired push subscription";
        continue;
      }
      const reason = error instanceof Error ? error.message : "Push delivery failed";
      const { error: receiptUpdateError } = await supabase.from(receiptTable)
        .update({ status: "failed", last_error: reason.slice(0, 1000) })
        .eq(idColumn, deliveryId).eq("subscription_id", subscription.id);
      if (receiptUpdateError) console.error("Could not save failed push state:", receiptUpdateError.message);
      deliveryError = reason;
    }
  }
  return deliveryError;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const expectedSecret = Deno.env.get("PUSH_CRON_SECRET");
  const providedSecret = request.headers.get("x-cron-secret") ?? "";
  if (!expectedSecret || !sameSecret(providedSecret, expectedSecret)) return new Response("Unauthorized", { status: 401 });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const vapidSubject = Deno.env.get("VAPID_SUBJECT");
  if (!url || !serviceKey || !vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    console.error("Missing Supabase or VAPID function secrets.");
    return Response.json({ error: "Push service is not configured." }, { status: 503 });
  }

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const { data: reminders, error: claimError } = await supabase.rpc("claim_due_reminders", { p_batch_size: 40 });
  if (claimError) {
    console.error("Could not claim due reminders:", claimError.message);
    return Response.json({ error: "Could not claim reminders." }, { status: 500 });
  }

  let delivered = 0;
  let deferred = 0;
  for (const reminder of (reminders ?? []) as Reminder[]) {
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from("push_subscriptions")
      .select("id,endpoint,p256dh,auth")
      .eq("user_id", reminder.user_id);

    if (subscriptionsError) {
      console.error("Could not load subscriptions for reminder:", subscriptionsError.message);
      await supabase.rpc("finish_reminder", { p_reminder_id: reminder.id, p_error: "Could not load push subscriptions" });
      deferred += 1;
      continue;
    }

    let deliveryError: string | null = subscriptions?.length ? null : "No active push subscriptions";
    for (const subscription of (subscriptions ?? []) as Subscription[]) {
      const { data: receipt, error: receiptError } = await supabase
        .from("push_delivery_receipts")
        .select("status,attempts")
        .eq("reminder_id", reminder.id)
        .eq("subscription_id", subscription.id)
        .maybeSingle();

      if (receiptError) {
        deliveryError = "Could not check previous push delivery";
        console.error(deliveryError, receiptError.message);
        break;
      }
      if (receipt?.status === "sent") continue;

      const { error: attemptError } = await supabase.from("push_delivery_receipts").upsert({
        reminder_id: reminder.id,
        subscription_id: subscription.id,
        user_id: reminder.user_id,
        status: "sending",
        attempts: (receipt?.attempts ?? 0) + 1,
        last_error: null,
      }, { onConflict: "reminder_id,subscription_id" });
      if (attemptError) {
        deliveryError = "Could not save push delivery state";
        console.error(deliveryError, attemptError.message);
        break;
      }

      const payload = JSON.stringify({
        title: "A little reminder 🐾",
        body: reminder.title,
        tag: `task-${reminder.task_id}`,
        url: `/?tab=Tasks&task=${encodeURIComponent(reminder.task_id)}`,
      });
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, payload);
        const { error: receiptUpdateError } = await supabase.from("push_delivery_receipts")
          .update({ status: "sent", delivered_at: new Date().toISOString(), last_error: null })
          .eq("reminder_id", reminder.id).eq("subscription_id", subscription.id);
        if (receiptUpdateError) throw receiptUpdateError;
      } catch (error) {
        const statusCode = typeof error === "object" && error !== null && "statusCode" in error ? Number(error.statusCode) : 0;
        if (statusCode === 404 || statusCode === 410) {
          const { error: deleteError } = await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
          if (deleteError) {
            deliveryError = "Could not remove expired push subscription";
            console.error(deliveryError, deleteError.message);
          }
          continue;
        }
        const reason = error instanceof Error ? error.message : "Push delivery failed";
        const { error: receiptUpdateError } = await supabase.from("push_delivery_receipts")
          .update({ status: "failed", last_error: reason.slice(0, 1000) })
          .eq("reminder_id", reminder.id).eq("subscription_id", subscription.id);
        if (receiptUpdateError) console.error("Could not save failed push state:", receiptUpdateError.message);
        deliveryError = reason;
      }
    }

    const { error: finishError } = await supabase.rpc("finish_reminder", {
      p_reminder_id: reminder.id,
      p_error: deliveryError,
    });
    if (finishError) {
      console.error("Could not finish reminder:", finishError.message);
      deferred += 1;
    } else if (deliveryError) deferred += 1;
    else delivered += 1;
  }

  const { error: queueSummaryError } = await supabase.rpc("queue_due_summaries");
  if (queueSummaryError) {
    console.error("Could not queue daily summaries:", queueSummaryError.message);
    return Response.json({ error: "Could not queue summaries." }, { status: 500 });
  }
  const { data: summaries, error: summaryClaimError } = await supabase.rpc("claim_due_summaries", { p_batch_size: 40 });
  if (summaryClaimError) {
    console.error("Could not claim daily summaries:", summaryClaimError.message);
    return Response.json({ error: "Could not claim summaries." }, { status: 500 });
  }

  let summariesDelivered = 0;
  for (const summary of (summaries ?? []) as Summary[]) {
    let body: string;
    if (summary.kind === "morning") {
      const { count, error } = await supabase.from("tasks").select("id", { count: "exact", head: true })
        .eq("user_id", summary.user_id).eq("due_date", summary.local_date).eq("status", "active");
      if (error) {
        await supabase.rpc("finish_summary", { p_summary_id: summary.id, p_error: "Could not count today's tasks" });
        deferred += 1;
        continue;
      }
      body = count ? `You have ${count} little plan${count === 1 ? "" : "s"} today. One kind thing at a time.` : "A fresh little day, with room for whatever you need.";
    } else {
      const { count, error } = await supabase.from("task_completions").select("id", { count: "exact", head: true })
        .eq("user_id", summary.user_id).eq("occurrence_date", summary.local_date);
      if (error) {
        await supabase.rpc("finish_summary", { p_summary_id: summary.id, p_error: "Could not count today's wins" });
        deferred += 1;
        continue;
      }
      body = count ? `You showed up for ${count} little win${count === 1 ? "" : "s"} today. Lovely work.` : "You made it through today. Rest is a lovely thing, too.";
    }

    const deliveryError = await deliverToUser(supabase, summary.user_id, summary.id, "summary", {
      title: summary.kind === "morning" ? "A gentle good morning ☀️" : "A little evening note 🌙",
      body,
      tag: `summary-${summary.kind}-${summary.local_date}`,
      url: "/",
    });
    const { error: finishError } = await supabase.rpc("finish_summary", {
      p_summary_id: summary.id,
      p_error: deliveryError,
    });
    if (finishError) {
      console.error("Could not finish summary:", finishError.message);
      deferred += 1;
    } else if (deliveryError) deferred += 1;
    else summariesDelivered += 1;
  }

  return Response.json({ claimed: reminders?.length ?? 0, delivered, deferred, summaries: summariesDelivered });
});
