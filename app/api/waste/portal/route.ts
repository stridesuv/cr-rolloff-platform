import { NextResponse } from "next/server";
import { applyPortalAction } from "@/lib/waste-store";
import { requireWastePortalApiAccess, WasteAccessError } from "@/lib/waste-session";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as
      | { tenantSlug: string; bookingId: string; action: "REQUEST_PICKUP" }
      | { tenantSlug: string; bookingId: string; action: "REQUEST_SWAP"; note?: string }
      | { tenantSlug: string; bookingId: string; action: "REQUEST_EXTENSION"; extraDays?: number }
      | { tenantSlug: string; invoiceId: string; action: "PAY_INVOICE" };
    const session = await requireWastePortalApiAccess(payload.tenantSlug);

    if (payload.action === "PAY_INVOICE") {
      return NextResponse.json(
        { error: "Online invoice payment is unavailable until Stripe checkout is configured for this environment." },
        { status: 503 },
      );
    }

    const booking = await applyPortalAction(
      payload.action === "REQUEST_EXTENSION"
        ? { ...payload, extraDays: Math.max(1, Number(payload.extraDays ?? 1)) }
        : payload,
      session.customerId,
    );

    return NextResponse.json({ booking });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to complete portal action" },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
