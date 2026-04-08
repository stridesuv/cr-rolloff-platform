import { NextResponse } from "next/server";
import { z } from "zod";
import { requestTenantAdminPasswordReset, resetTenantAdminPassword } from "@/lib/waste-store";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getAppUrl, hasSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  tenantSlug: z.string().min(1),
  email: z.string().email(),
});

const resetSchema = z.object({
  token: z.string().min(12),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const payload = requestSchema.parse(await request.json());
    const limiter = enforceRateLimit(`waste-admin-reset:${payload.tenantSlug}:${payload.email.toLowerCase()}`, 3, 1000 * 60 * 30);

    if (!limiter.success) {
      return NextResponse.json({ error: "Too many reset requests. Please wait before trying again." }, { status: 429 });
    }

    if (hasSupabaseEnv()) {
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.resetPasswordForEmail(payload.email, {
        redirectTo: `${getAppUrl()}/ops/reset-password`,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        ok: true,
        message: "If that admin account exists, a password recovery email has been sent.",
      });
    }

    const reset = await requestTenantAdminPasswordReset(payload.tenantSlug, payload.email);

    return NextResponse.json({
      ok: true,
      resetPath: reset?.resetPath,
      expiresAt: reset?.expiresAt,
      message: "If that admin account exists, a reset link has been generated.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to request a reset link." },
      { status: 400 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    if (hasSupabaseEnv()) {
      return NextResponse.json(
        { error: "Supabase password recovery is handled from the emailed recovery link." },
        { status: 400 },
      );
    }

    const payload = resetSchema.parse(await request.json());
    const result = await resetTenantAdminPassword(payload.token, payload.password);

    return NextResponse.json({
      ok: true,
      next: `/ops/login?email=${encodeURIComponent(result.email)}`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to reset that password." },
      { status: 400 },
    );
  }
}
