// Campus Eats meal-time Web Push sender.
// Invoked every minute by Supabase Cron. Each user's meal times are evaluated
// in their saved IANA time zone, and each device/meal/date is sent at most once.
import * as webpush from "web-push";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = getServiceRoleKey();
const CRON_SECRET = Deno.env.get("MEAL_PUSH_CRON_SECRET") ?? "";
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "";

function getServiceRoleKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, string>;
      const value = Object.values(parsed).find(v => typeof v === "string" && v.startsWith("sb_secret_"));
      if (value) return value;
    } catch {
      // Continue to the configuration error below.
    }
  }
  return "";
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

type LocalParts = Record<string, string>;
type UserState = { user_id: string; data: Record<string, unknown> };
type PushSubscriptionRow = {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

function localParts(date: Date, timeZone: string): LocalParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const result: LocalParts = {};
  for (const part of parts) if (part.type !== "literal") result[part.type] = part.value;
  return result;
}

function getAbsoluteWeekKey(year: number, month: number, day: number, weekStart: number): number {
  const dayMs = 24 * 60 * 60 * 1000;
  const dateUtc = Date.UTC(year, month - 1, day);
  const epochUtc = Date.UTC(2020, 0, 1);
  const dateDow = new Date(dateUtc).getUTCDay();
  const epochDow = new Date(epochUtc).getUTCDay();
  const dateStart = dateUtc - ((dateDow - weekStart + 7) % 7) * dayMs;
  const epochStart = epochUtc - ((epochDow - weekStart + 7) % 7) * dayMs;
  return Math.round((dateStart - epochStart) / (7 * dayMs));
}

function getLegacyWeekOffset(
  today: { year: number; month: number; day: number },
  lastOpenDate: unknown,
  weekStart: number,
): number {
  if (typeof lastOpenDate !== "string") return 0;
  const match = lastOpenDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return 0;
  const [, y, m, d] = match;
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const savedUtc = Date.UTC(Number(y), Number(m) - 1, Number(d));
  const todayDow = new Date(todayUtc).getUTCDay();
  const savedDow = new Date(savedUtc).getUTCDay();
  const dayMs = 24 * 60 * 60 * 1000;
  const todayStart = todayUtc - ((todayDow - weekStart + 7) % 7) * dayMs;
  const savedStart = savedUtc - ((savedDow - weekStart + 7) % 7) * dayMs;
  return Math.round((todayStart - savedStart) / (7 * dayMs));
}

function getMealForDate(data: Record<string, unknown>, local: LocalParts, type: string): string {
  const prefs = (data.prefs ?? {}) as Record<string, unknown>;
  const weekStartRaw = Number(prefs.weekStart ?? 1);
  const weekStart = Number.isInteger(weekStartRaw) && weekStartRaw >= 0 && weekStartRaw <= 6 ? weekStartRaw : 1;
  const year = Number(local.year);
  const month = Number(local.month);
  const day = Number(local.day);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const dayIndex = (weekday - weekStart + 7) % 7;
  const absoluteWeekKey = getAbsoluteWeekKey(year, month, day, weekStart);
  const planKey = data.plansSchemaV === 2
    ? String(absoluteWeekKey)
    : String(getLegacyWeekOffset({ year, month, day }, data.lastOpenDate, weekStart));
  const plans = (data.allPlans ?? {}) as Record<string, unknown>;
  const week = plans[planKey] as Array<Record<string, unknown>> | undefined;
  const dayPlan = Array.isArray(week) ? week[dayIndex] : undefined;
  const meal = (dayPlan?.[type] ?? null) as { name?: string } | null;
  const mealStatus = (data.mealStatus ?? {}) as Record<string, { status?: string } | undefined>;
  const slotKey = `${planKey}|${dayIndex}|${type}`;
  const status = mealStatus[slotKey]?.status;
  if (!meal?.name) return "No meal planned";
  if (status === "skip") return `${meal.name} (Eating out)`;
  if (status === "leftover") return `${meal.name} (Leftovers)`;
  return meal.name;
}

async function supabaseRequest(path: string, init: RequestInit = {}): Promise<{ ok: boolean; data: unknown; text: string }> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  return { ok: response.ok, data, text };
}

async function claimPush(subscriptionId: string, localDate: string, mealType: string): Promise<boolean> {
  const result = await supabaseRequest("rpc/claim_meal_push", {
    method: "POST",
    body: JSON.stringify({
      p_subscription_id: subscriptionId,
      p_local_date: localDate,
      p_meal_type: mealType,
    }),
  });
  if (!result.ok) throw new Error(`Could not claim push delivery: ${result.text}`);
  return result.data === true;
}

async function updatePushLog(
  subscriptionId: string,
  localDate: string,
  mealType: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const query = `meal_push_log?subscription_id=eq.${encodeURIComponent(subscriptionId)}` +
    `&local_date=eq.${encodeURIComponent(localDate)}&meal_type=eq.${encodeURIComponent(mealType)}`;
  const result = await supabaseRequest(query, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch),
  });
  if (!result.ok) throw new Error(`Could not update push log: ${result.text}`);
}

async function removeSubscription(subscriptionId: string): Promise<void> {
  const result = await supabaseRequest(`push_subscriptions?id=eq.${encodeURIComponent(subscriptionId)}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  if (!result.ok) throw new Error(`Could not remove expired push subscription: ${result.text}`);
}

function enabledMealSlots(config: Record<string, unknown>) {
  return ["breakfast", "lunch", "dinner"].flatMap(type => {
    const slot = (config[type] ?? {}) as Record<string, unknown>;
    const time = typeof slot.time === "string" ? slot.time : "";
    if (slot.enabled !== true || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return [];
    return [{ type, time, label: type[0].toUpperCase() + type.slice(1) }];
  });
}

const MEAL_EMOJI: Record<string, string> = { breakfast: "🍳", lunch: "🥪", dinner: "🍽️" };

const PLAN_REMINDERS = [
  { kind: "plan", delay: 0, title: "🗓️ Design your meal plan!", body: "Time to plan your week." },
  { kind: "plan-check", delay: 60, title: "📝 Did you design your meal plan yet?", body: "Open Campus Eats to check your week." },
];

// Which weekly reminders are due this minute. Works across midnight and week ends.
function duePlanReminders(config: Record<string, unknown>, now: Date, timeZone: string) {
  const weekly = (config.weekly ?? {}) as Record<string, unknown>;
  const day = Number(weekly.day); // 0 = Sunday
  const time = typeof weekly.time === "string" ? weekly.time : "";
  if (weekly.enabled !== true || !Number.isInteger(day) || day < 0 || day > 6 ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return [];
  const local = localParts(now, timeZone);
  const weekday = new Date(Date.UTC(Number(local.year), Number(local.month) - 1, Number(local.day))).getUTCDay();
  const current = weekday * 1440 + Number(local.hour) * 60 + Number(local.minute);
  const [hour, minute] = time.split(":").map(Number);
  const scheduled = day * 1440 + hour * 60 + minute;
  const week = 7 * 1440;
  return PLAN_REMINDERS.flatMap(reminder => {
    const late = (current - scheduled - reminder.delay + 2 * week) % week;
    if (late > 2) return [];
    // Date of the scheduled minute, so a window that spans midnight sends once.
    const due = localParts(new Date(now.getTime() - late * 60000), timeZone);
    return [{ ...reminder, localDate: `${due.year}-${due.month}-${due.day}` }];
  });
}

// Returns true only the first time this device/date/reminder is recorded.
async function claimPlanPush(subscriptionId: string, localDate: string, kind: string): Promise<boolean> {
  const result = await supabaseRequest("plan_push_log?on_conflict=subscription_id,local_date,kind", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ subscription_id: String(subscriptionId), local_date: localDate, kind }),
  });
  if (!result.ok) throw new Error(`Could not claim planning reminder: ${result.text}`);
  return Array.isArray(result.data) && result.data.length > 0;
}

async function sendPush(subscription: PushSubscriptionRow, message: { title: string; body: string; tag: string }): Promise<void> {
  const webSubscription = {
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.p256dh, auth: subscription.auth },
  };
  const payload = JSON.stringify({
    title: message.title,
    body: message.body,
    icon: "/icons/campus-eats-192.png",
    badge: "/icons/campus-eats-192.png",
    tag: message.tag,
    url: "/",
  });
  await webpush.sendNotification(webSubscription, payload, {
    TTL: 3600,
    urgency: "normal",
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const suppliedSecret = req.headers.get("x-meal-push-secret") ?? "";
  if (!CRON_SECRET || suppliedSecret !== CRON_SECRET) return json({ error: "Unauthorized" }, 401);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json({ error: "Supabase server credentials are missing" }, 500);
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    return json({ error: "VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT must be configured" }, 500);
  }

  try {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Invalid VAPID configuration";
    return json({ error: detail }, 500);
  }

  const [subscriptionsResult, usersResult] = await Promise.all([
    supabaseRequest("push_subscriptions?select=id,user_id,endpoint,p256dh,auth"),
    supabaseRequest("user_state?select=user_id,data"),
  ]);
  if (!subscriptionsResult.ok) return json({ error: `Could not load push subscriptions: ${subscriptionsResult.text}` }, 500);
  if (!usersResult.ok) return json({ error: `Could not load user plans: ${usersResult.text}` }, 500);

  const subscriptions = (subscriptionsResult.data ?? []) as PushSubscriptionRow[];
  const users = (usersResult.data ?? []) as UserState[];
  const usersById = new Map(users.map(row => [row.user_id, row.data ?? {}]));
  const now = new Date();
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let expired = 0;

  for (const subscription of subscriptions) {
    const data = usersById.get(subscription.user_id);
    if (!data) { skipped++; continue; }
    try {
      const prefs = (data.prefs ?? {}) as Record<string, unknown>;
      const config = (prefs.mealNotifications ?? {}) as Record<string, unknown>;
      const timeZone = typeof config.timeZone === "string" && config.timeZone
        ? config.timeZone : "America/Denver";
      let local: LocalParts;
      try { local = localParts(now, timeZone); }
      catch { skipped++; continue; }

      const currentMinute = Number(local.hour) * 60 + Number(local.minute);
      const localDate = `${local.year}-${local.month}-${local.day}`;
      let gone = false;
      for (const reminder of duePlanReminders(config, now, timeZone)) {
        try {
          if (!await claimPlanPush(subscription.id, reminder.localDate, reminder.kind)) continue;
          await sendPush(subscription, {
            title: reminder.title,
            body: reminder.body,
            tag: `campus-eats-${reminder.localDate}-${reminder.kind}`,
          });
          sent++;
        } catch (error) {
          const statusCode = Number((error as { statusCode?: number })?.statusCode ?? 0);
          if (statusCode === 404 || statusCode === 410) {
            await removeSubscription(subscription.id);
            expired++;
            gone = true;
            break;
          }
          console.error("Planning reminder failed:", error);
          failed++;
        }
      }
      if (gone) continue;

      const slots = enabledMealSlots(config);
      for (const slot of slots) {
        const [hour, minute] = slot.time.split(":").map(Number);
        const scheduledMinute = hour * 60 + minute;
        // The small window tolerates cron jitter. The log prevents duplicates.
        if (currentMinute < scheduledMinute || currentMinute > scheduledMinute + 2) {
          skipped++;
          continue;
        }

        const claimed = await claimPush(subscription.id, localDate, slot.type);
        if (!claimed) { skipped++; continue; }
        const mealName = getMealForDate(data, local, slot.label);
        try {
          await sendPush(subscription, {
            title: `${MEAL_EMOJI[slot.type]} ${slot.label}`,
            body: mealName,
            tag: `campus-eats-${localDate}-${slot.type}`,
          });
          await updatePushLog(subscription.id, localDate, slot.type, {
            status: "sent",
            sent_at: new Date().toISOString(),
            last_error: null,
          });
          sent++;
        } catch (sendError) {
          const pushError = sendError as {
            statusCode?: number;
            body?: string;
          };

          const detail = sendError instanceof Error
            ? sendError.message
            : "Web Push delivery failed";

          const statusCode = Number(pushError?.statusCode ?? 0);
          const responseBody = pushError?.body ?? "";

          const diagnostic = [
            statusCode ? `HTTP ${statusCode}` : "HTTP status unknown",
            detail,
            responseBody ? `Response: ${responseBody}` : "",
          ].filter(Boolean).join(" | ");

          console.error("Web Push delivery error:", {
            statusCode,
            message: detail,
            responseBody,
          });
          if (statusCode === 404 || statusCode === 410) {
            await removeSubscription(subscription.id);
            expired++;
            break;
          }
          await updatePushLog(subscription.id, localDate, slot.type, {
            status: "failed",
            last_error: diagnostic.slice(0, 500),
          });
          failed++;
        }
      }
    } catch (error) {
      console.error("Meal push delivery failed for one subscription:", error);
      failed++;
    }
  }

  return json({ ok: true, sent, skipped, failed, expired, subscriptions: subscriptions.length });
});
