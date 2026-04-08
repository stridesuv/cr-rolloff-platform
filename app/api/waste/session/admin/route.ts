import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAdminSessionNext, startAdminSession } from "@/lib/waste-route-logic";
import { getPrismaTenantAdminSessionByAuthUserId, linkPrismaTenantAdminAuthUser } from "@/lib/waste-db";
import { authenticateTenantAdmin } from "@/lib/waste-store";
import { clearWasteSessions, applyWasteAdminSession } from "@/lib/waste-session";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const adminSessionSchema = z.object({
  tenantSlug: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  nextPath: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const payload = adminSessionSchema.parse(await request.json());

    if (hasSupabaseEnv()) {
      const limiter = enforceRateLimit(`waste-admin:${payload.tenantSlug}:${payload.email.toLowerCase()}`, 8, 1000 * 60 * 10);

      if (!limiter.success) {
        return NextResponse.json(
          { error: "Too many admin sign-in attempts. Please wait and try again." },
          { status: 429 },
        );
      }

      const supabase = await createServerSupabaseClient();
      const { error, data } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });

      if (error || !data.user) {
        return NextResponse.json({ error: "Invalid office credentials." }, { status: 401 });
      }

      const session =
        (await getPrismaTenantAdminSessionByAuthUserId(data.user.id)) ??
        (await linkPrismaTenantAdminAuthUser(payload.tenantSlug, payload.email, data.user.id));

      if (!session) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "That account is not assigned to an internal operations role." },
          { status: 403 },
        );
      }

      return NextResponse.json({ ok: true, next: resolveAdminSessionNext(session.role, payload.nextPath) });
    }

    const { next, session } = await startAdminSession(payload, {
      enforceRateLimit,
      authenticateTenantAdmin,
    });
    const response = NextResponse.json({ ok: true, next });
    applyWasteAdminSession(response, session);
    return response;
  } catch (error) {
    const status =
      error instanceof Error && error.message === "Too many admin sign-in attempts. Please wait and try again."
        ? 429
        : error instanceof Error && error.message === "Invalid office credentials."
          ? 401
          : 400;

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to start admin session." },
      { status },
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
