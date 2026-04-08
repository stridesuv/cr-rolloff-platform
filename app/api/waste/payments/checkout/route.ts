import { NextResponse } from "next/server";
import { z } from "zod";
import { createWasteInvoiceCheckoutSession } from "@/lib/waste-store";
import { requireWastePortalApiAccess, WasteAccessError } from "@/lib/waste-session";
import { enforceRateLimit } from "@/lib/rate-limit";

const checkoutSchema = z.object({
  tenantSlug: z.string().min(1),
  invoiceId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const payload = checkoutSchema.parse(await request.json());
    const session = await requireWastePortalApiAccess(payload.tenantSlug);
    const limiter = enforceRateLimit(`waste-payment:${payload.tenantSlug}:${session.customerId}`, 6, 1000 * 60 * 10);

    if (!limiter.success) {
      return NextResponse.json({ error: "Too many payment attempts. Please wait and try again." }, { status: 429 });
    }

    const origin = new URL(request.url).origin;
    const checkout = await createWasteInvoiceCheckoutSession({
      tenantSlug: payload.tenantSlug,
      invoiceId: payload.invoiceId,
      origin,
      customerId: session.customerId,
    });

    return NextResponse.json(checkout);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start invoice checkout." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
