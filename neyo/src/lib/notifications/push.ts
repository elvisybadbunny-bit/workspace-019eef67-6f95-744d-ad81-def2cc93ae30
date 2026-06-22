/**
 * Web Push transport (I.86 / A.7).
 * Uses stored browser/PWA subscriptions and VAPID keys when configured. In dev
 * without keys, it logs to console but still keeps the subscription pipeline
 * testable. This is the channel that allows notifications to arrive even when
 * the user is not inside the messages screen.
 */
import webpush from "web-push";
import { db } from "@/lib/db";

export interface SendPushResult {
  ok: boolean;
  provider: "dev-console" | "web-push";
  sent?: number;
  failed?: number;
}

function vapidReady() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export async function sendPush(
  userId: string,
  title: string,
  body: string,
  href = "/dashboard"
): Promise<SendPushResult> {
  const subscriptions = await db.webPushSubscription.findMany({ where: { userId } });
  if (!vapidReady() || subscriptions.length === 0) {
    console.log(`\n[PUSH → user:${userId}] ${title} — ${body}\n`);
    return { ok: true, provider: "dev-console", sent: 0, failed: 0 };
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:support@neyo.co.ke",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  let sent = 0;
  let failed = 0;
  const payload = JSON.stringify({ title, body, href });
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      sent++;
    } catch (e: any) {
      failed++;
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await db.webPushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
      }
    }
  }
  return { ok: sent > 0, provider: "web-push", sent, failed };
}

export const PUSH_CONFIGURED = vapidReady();
