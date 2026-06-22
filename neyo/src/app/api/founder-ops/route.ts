import { NextRequest } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/core/session";
import { ok, handleError, fail } from "@/lib/api/respond";
import { db } from "@/lib/db";
import {
  neyoBuildLogSchema,
  neyoMetricSnapshotSchema,
  neyoFounderOpsEntrySchema,
  neyoCustomerInterviewSchema,
  founderOpsListQuerySchema,
  founderOpsIdSchema,
} from "@/lib/validations/founder-ops";
import {
  founderOpsDashboard,
  listBuildLogs,
  upsertBuildLog,
  deleteBuildLog,
  listMetricSnapshots,
  upsertMetricSnapshot,
  deleteMetricSnapshot,
  listFounderOpsEntries,
  upsertFounderOpsEntry,
  deleteFounderOpsEntry,
  listCustomerInterviews,
  createCustomerInterview,
  updateCustomerInterview,
  deleteCustomerInterview,
} from "@/lib/services/founder-ops.service";

export const dynamic = "force-dynamic";

const viewSchema = z.enum(["dashboard", "build_logs", "metrics", "entries", "interviews", "settings"]);
const actionSchema = z.object({
  action: z.enum([
    "upsert_build_log",
    "delete_build_log",
    "upsert_metric",
    "delete_metric",
    "upsert_entry",
    "delete_entry",
    "create_interview",
    "update_interview",
    "delete_interview",
    "update_platform_setting",
    "update_school_subscription",
    "send_broadcast",
  ]),
  id: z.string().optional(),
  data: z.unknown().optional(),
});

function parseId(id: string | undefined) {
  return founderOpsIdSchema.parse({ id }).id;
}

/**
 * GET /api/founder-ops
 * NEYO company internal ops. SUPER_ADMIN only.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole("SUPER_ADMIN");
    const url = new URL(req.url);
    const view = viewSchema.parse(url.searchParams.get("view") || "dashboard");
    const limit = Number(url.searchParams.get("limit") || 50);

    if (view === "dashboard") return ok({ dashboard: await founderOpsDashboard() });
    if (view === "build_logs") return ok({ buildLogs: await listBuildLogs(limit) });
    if (view === "metrics") return ok({ metrics: await listMetricSnapshots(limit) });
    
    if (view === "settings") {
      // Retrieve Platform settings (maintenance switches, legal copy, tier pricing)
      const settings = await db.platformSetting.findMany({
        orderBy: { key: "asc" },
      });
      // Retrieve all registered school accounts and active subscription plans
      const schools = await db.tenant.findMany({
        include: {
          subscription: true,
        },
        orderBy: { onboardedAt: "desc" },
      });
      // Retrieve NEYO Waitlist and Demo Requests (G.22/G.31 integration)
      const waitlist = await db.neyoFounderOpsEntry.findMany({
        where: { kind: "WAITLIST" },
        orderBy: { createdAt: "desc" },
      });
      return ok({ settings, schools, waitlist });
    }

    if (view === "entries") {
      const query = founderOpsListQuerySchema.parse({
        kind: url.searchParams.get("kind") || undefined,
        status: url.searchParams.get("status") || undefined,
        limit,
      });
      return ok({ entries: await listFounderOpsEntries(query) });
    }
    if (view === "interviews") {
      return ok({ interviews: await listCustomerInterviews(limit, url.searchParams.get("status") || undefined) });
    }

    return ok({ dashboard: await founderOpsDashboard() });
  } catch (err) {
    return handleError(err);
  }
}

/** POST /api/founder-ops — mutate NEYO company ops records. SUPER_ADMIN only. */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("SUPER_ADMIN");
    const body = actionSchema.parse(await req.json().catch(() => ({})));

    switch (body.action) {
      case "upsert_build_log":
        return ok({ buildLog: await upsertBuildLog(user, neyoBuildLogSchema.parse(body.data)) });
      case "delete_build_log":
        return ok(await deleteBuildLog(parseId(body.id)));

      case "upsert_metric":
        return ok({ metric: await upsertMetricSnapshot(user, neyoMetricSnapshotSchema.parse(body.data)) });
      case "delete_metric":
        return ok(await deleteMetricSnapshot(parseId(body.id)));

      case "upsert_entry":
        return ok({ entry: await upsertFounderOpsEntry(user, neyoFounderOpsEntrySchema.parse(body.data)) });
      case "delete_entry":
        return ok(await deleteFounderOpsEntry(parseId(body.id)));

      case "create_interview":
        return ok({ interview: await createCustomerInterview(user, neyoCustomerInterviewSchema.parse(body.data)) }, 201);
      case "update_interview":
        return ok({ interview: await updateCustomerInterview(parseId(body.id), neyoCustomerInterviewSchema.parse(body.data)) });
      case "delete_interview":
        return ok(await deleteCustomerInterview(parseId(body.id)));

      case "update_platform_setting": {
        const inputSetting = z.object({
          key: z.string().min(1),
          value: z.string(),
        }).parse(body.data);

        const updated = await db.platformSetting.upsert({
          where: { key: inputSetting.key },
          create: { key: inputSetting.key, value: inputSetting.value, updatedBy: user.fullName },
          update: { value: inputSetting.value, updatedBy: user.fullName },
        });

        // Audit Log Entry
        await db.auditLog.create({
          data: {
            tenantId: user.tenantId,
            actorId: user.id,
            actorName: user.fullName,
            action: "platform.setting_updated",
            entityType: "PlatformSetting",
            entityId: updated.key,
            metadata: JSON.stringify({ key: inputSetting.key, valueLength: inputSetting.value.length }),
          },
        });

        return ok({ success: true, setting: updated });
      }

      case "update_school_subscription": {
        const inputSub = z.object({
          tenantId: z.string().min(1),
          planKey: z.string(),
          status: z.string(),
          grandfatheredPrice: z.coerce.number().int(),
          gracePeriodDays: z.coerce.number().int(),
        }).parse(body.data);

        // Calculate grace period expiration if status is "GRACE"
        const graceEndsAt = inputSub.status === "GRACE"
          ? new Date(Date.now() + inputSub.gracePeriodDays * 24 * 3600_000)
          : null;

        const updatedSub = await db.subscription.upsert({
          where: { tenantId: inputSub.tenantId },
          create: {
            tenantId: inputSub.tenantId,
            planKey: inputSub.planKey,
            status: inputSub.status,
            grandfatheredPrice: inputSub.grandfatheredPrice,
            currentPeriodEnd: new Date(Date.now() + 120 * 24 * 3600_000), // Default 120-day term limits
            graceEndsAt,
          },
          update: {
            planKey: inputSub.planKey,
            status: inputSub.status,
            grandfatheredPrice: inputSub.grandfatheredPrice,
            graceEndsAt,
          },
        });

        // Audit Log Entry
        await db.auditLog.create({
          data: {
            tenantId: user.tenantId,
            actorId: user.id,
            actorName: user.fullName,
            action: "platform.subscription_override",
            entityType: "Subscription",
            entityId: updatedSub.id,
            metadata: JSON.stringify({ ...inputSub, graceEndsAt }),
          },
        });

        return ok({ success: true, subscription: updatedSub });
      }

      case "send_broadcast": {
        const inputBroadcast = z.object({
          message: z.string().min(1),
        }).parse(body.data);

        // Fetch all onboarded school contacts
        const activeTenants = await db.tenant.findMany({
          where: { phone: { not: null } },
          select: { name: true, phone: true },
        });

        // Loopback / SMS API dispatch simulation (A.7 Seam)
        console.log(`[NEYO BROADCAST ENGINE] Sending SMS broadcast to ${activeTenants.length} subscribers: "${inputBroadcast.message}"`);

        await db.auditLog.create({
          data: {
            tenantId: user.tenantId,
            actorId: user.id,
            actorName: user.fullName,
            action: "platform.sms_broadcast",
            entityType: "PlatformSetting",
            metadata: JSON.stringify({ message: inputBroadcast.message, count: activeTenants.length }),
          },
        });

        return ok({ success: true, count: activeTenants.length });
      }
    }
  } catch (err) {
    return handleError(err);
  }
}
