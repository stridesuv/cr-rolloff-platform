import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/rate-limit";
import { linkPrismaPortalCustomerAuthUser } from "@/lib/waste-db";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const portalRegisterSchema = z.object({
  tenantSlug: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  orderNumber: z.string().min(3),
  nextPath: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const payload = portalRegisterSchema.parse(await request.json());

    if (!hasSupabaseEnv()) {
      return NextResponse.json(
        { error: "Portal registration uses Supabase Auth and is only available once Supabase is configured." },
        { status: 400 },
      );
    }

    const limiter = enforceRateLimit(`waste-portal-register:${payload.tenantSlug}:${payload.email.toLowerCase()}`, 5, 1000 * 60 * 15);

    if (!limiter.success) {
      return NextResponse.json({ error: "Too many portal activation attempts. Please wait and try again." }, { status: 429 });
    }

    const supabase = await createServerSupabaseClient();
    let authUserId: string | null = null;

    const signUp = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          tenantSlug: payload.tenantSlug,
          orderNumber: payload.orderNumber.trim().toUpperCase(),
        },
      },
    });

    if (signUp.error) {
      const signIn = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });

      if (signIn.error || !signIn.data.user) {
        return NextResponse.json(
          { error: signUp.error.message || "We could not activate that portal account." },
          { status: 400 },
        );
      }

      authUserId = signIn.data.user.id;
    } else {
      authUserId = signUp.data.user?.id ?? null;

      if (!authUserId) {
        return NextResponse.json(
          { error: "Portal sign-up succeeded, but no auth user was returned." },
          { status: 400 },
        );
      }

      if (!signUp.data.session) {
        const signIn = await supabase.auth.signInWithPassword({
          email: payload.email,
          password: payload.password,
        });

        if (signIn.error || !signIn.data.user) {
          return NextResponse.json(
            { error: "Check your inbox to confirm the new portal account, then sign in." },
            { status: 400 },
          );
        }

        authUserId = signIn.data.user.id;
      }
    }

    const session = await linkPrismaPortalCustomerAuthUser(
      payload.tenantSlug,
      payload.email,
      payload.orderNumber,
      authUserId,
    );

    if (!session) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "We could not match that email and order number to a customer account." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      next: payload.nextPath || `/t/${session.tenantSlug}/portal`,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to activate that portal account." },
      { status: 400 },
    );
  }
}
