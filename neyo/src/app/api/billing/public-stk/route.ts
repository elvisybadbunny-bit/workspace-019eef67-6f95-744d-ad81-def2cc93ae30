import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { initiateStkPush } from "@/lib/services/payment.service";
import { normalizeKePhone } from "@/lib/validations/auth";
import { ok, fail, handleError } from "@/lib/api/respond";

export const dynamic = "force-dynamic";

const schema = z.object({
  tenantId: z.string().min(1),
  phone: z.string().min(1, "Phone is required"),
});

/** POST /api/billing/public-stk — Trigger instant M-Pesa payment for expired SaaS school subscriptions */
export async function POST(req: NextRequest) {
  try {
    const input = schema.parse(await req.json().catch(() => ({})));
    const phone = normalizeKePhone(input.phone);
    if (!phone) return fail("VALIDATION_ERROR", "Enter a valid Kenyan phone.", 422);

    // Load the tenant school and subscription details
    const tenant = await db.tenant.findUnique({
      where: { id: input.tenantId },
      include: { subscription: true },
    });

    if (!tenant) {
      return fail("NOT_FOUND", "School tenant not found.", 404);
    }

    const sub = tenant.subscription;
    const price = sub ? sub.grandfatheredPrice : 15000; // Fallback to 15,000 KES standard if not set

    // We use the school's unique slug as the M-Pesa Account Reference.
    // This allows the payment webhook callback to automatically identify which school paid!
    const accountRef = tenant.slug.toUpperCase().slice(0, 20);

    // Initiate centralized STK push using NEYO's parent merchant creds
    const result = await initiateStkPush(tenant.id, {
      amount: price === 0 ? 15000 : price, // Ensure non-zero payment
      phone,
      accountRef,
      description: `SaaS Subscription for ${tenant.name}`.slice(0, 60),
    });

    return ok({
      success: true,
      message: "M-Pesa STK push initiated!",
      checkoutRequestId: result.checkoutRequestId,
    });
  } catch (err) {
    return handleError(err);
  }
}
