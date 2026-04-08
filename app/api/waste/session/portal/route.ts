import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticatePortalCustomer } from "@/lib/waste-store";
import { clearWasteSessions, applyWastePortalSession } from "@/lib/waste-session";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getPrismaPortalCustomerSessionByAuthUserId, linkPrismaPortalCustomerAuthUser } from "@/lib/waste-db";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const portalSessionSchema = z.object({
  tenantSlug: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8).optional(),
  orderNumber: z.string().min(3).optional(),
  nextPath: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const payload = portalSessionSchema.parse(await request.json());
    const limiter = enforceRateLimit(`waste-portal:${payload.tenantSlug}:${payload.email.toLowerCase()}`, 8, 1000 * 60 * 10);

    if (!limiter.success) {
      return NextResponse.json({ error: "Too many portal access attempts. Please wait and try again." }, { status: 429 });
    }

    if (hasSupabaseEnv()) {
      if (!payload.password) {
        return NextResponse.json({ error: "Enter your portal password to sign in." }, { status: 400 });
      }

      const supabase = await createServerSupabaseClient();
      const { error, data } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });

      if (error || !data.user) {
        return NextResponse.json({ error: "Invalid customer login." }, { status: 401 });
      }

      const session =
        (await getPrismaPortalCustomerSessionByAuthUserId(data.user.id, payload.tenantSlug)) ??
        (payload.orderNumber
          ? await linkPrismaPortalCustomerAuthUser(payload.tenantSlug, payload.email, payload.orderNumber, data.user.id)
          : null);

      if (!session) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "That portal account is not linked to a matching customer booking yet." },
          { status: 403 },
        );
      }

      return NextResponse.json({ ok: true, next: payload.nextPath || `/t/${session.tenantSlug}/portal` });
    }

    if (!payload.orderNumber) {
      return NextResponse.json({ error: "Enter the order number from your booking confirmation." }, { status: 400 });
    }

    const session = await authenticatePortalCustomer(payload.tenantSlug, payload.email, payload.orderNumber);

    if (!session) {
      return NextResponse.json(
        { error: "We could not match that email and order number." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ ok: true, next: payload.nextPath || `/t/${session.tenantSlug}/portal` });
    applyWastePortalSession(response, { tenantSlug: session.tenantSlug, customerId: session.customerId });
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start portal session." },
      { status: 400 },
    );
  }
}

export async function DELETE() {
  if (hasSupabaseEnv()) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  }

  const response = NextResponse.json({ ok: true });
  clearWasteSessions(response);
  return response;
}
