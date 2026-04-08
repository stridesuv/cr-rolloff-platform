import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import {
  getPrismaPortalCustomerSessionByAuthUserId,
  getPrismaTenantAdminSessionByAuthUserId,
} from "@/lib/waste-db";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const WASTE_ADMIN_SESSION_COOKIE = "waste_admin_session";
export const WASTE_PORTAL_SESSION_COOKIE = "waste_portal_session";

type WasteAdminSession = {
  tenantSlug: string;
  userId: string;
  email: string;
  role: "COMPANY_ADMIN" | "DISPATCHER" | "OFFICE_STAFF" | "BILLING" | "DRIVER";
};

type WastePortalSession = {
  tenantSlug: string;
  customerId: string;
};

export class WasteAccessError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "WasteAccessError";
    this.status = status;
  }
}

function parseSessionCookie<T>(value: string | undefined | null) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

async function getSupabaseAuthUserId() {
  if (!hasSupabaseEnv()) {
    return null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user?.id ?? null;
  } catch {
    return null;
  }
}

function sessionCookieOptions() {
  return {
    path: "/",
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 12,
  };
}

function expiredCookieOptions() {
  return {
    path: "/",
    expires: new Date(0),
  };
}

export async function getWasteAdminSession() {
  const authUserId = await getSupabaseAuthUserId();

  if (authUserId) {
    return getPrismaTenantAdminSessionByAuthUserId(authUserId);
  }

  const cookieStore = await cookies();
  return parseSessionCookie<WasteAdminSession>(cookieStore.get(WASTE_ADMIN_SESSION_COOKIE)?.value);
}

export async function getWastePortalSession() {
  const authUserId = await getSupabaseAuthUserId();

  if (authUserId) {
    return getPrismaPortalCustomerSessionByAuthUserId(authUserId);
  }

  const cookieStore = await cookies();
  return parseSessionCookie<WastePortalSession>(cookieStore.get(WASTE_PORTAL_SESSION_COOKIE)?.value);
}

export function applyWasteAdminSession(response: NextResponse, session: WasteAdminSession) {
  if (!hasSupabaseEnv()) {
    response.cookies.set(WASTE_ADMIN_SESSION_COOKIE, JSON.stringify(session), sessionCookieOptions());
  }
}

export function applyWastePortalSession(response: NextResponse, session: WastePortalSession) {
  if (!hasSupabaseEnv()) {
    response.cookies.set(WASTE_PORTAL_SESSION_COOKIE, JSON.stringify(session), sessionCookieOptions());
  }
}

export function clearWasteSessions(response: NextResponse) {
  response.cookies.set(WASTE_ADMIN_SESSION_COOKIE, "", expiredCookieOptions());
  response.cookies.set(WASTE_PORTAL_SESSION_COOKIE, "", expiredCookieOptions());
}

export async function requireWasteAdminPageAccess(tenantSlug: string, nextPath: string) {
  const session = await getWasteAdminSession();

  if (!session || session.tenantSlug !== tenantSlug) {
    const next = encodeURIComponent(nextPath);
    redirect(`/ops/login?next=${next}`);
  }

  return session;
}

export async function requireWasteAdminWorkspacePage(nextPath: string) {
  const session = await getWasteAdminSession();

  if (!session?.tenantSlug) {
    const next = encodeURIComponent(nextPath);
    redirect(`/ops/login?next=${next}`);
  }

  return session;
}

export async function requireWasteAdminRolePageAccess(
  nextPath: string,
  allowedRoles: Array<WasteAdminSession["role"]>,
) {
  const session = await requireWasteAdminWorkspacePage(nextPath);

  if (!allowedRoles.includes(session.role)) {
    redirect("/ops/dashboard");
  }

  return session;
}

export async function requireWastePortalPageAccess(tenantSlug: string, nextPath: string) {
  const session = await getWastePortalSession();

  if (!session || session.tenantSlug !== tenantSlug) {
    const next = encodeURIComponent(nextPath);
    redirect(`/portal-access?next=${next}`);
  }

  return session;
}

export async function requireWasteAdminApiAccess(tenantSlug: string) {
  const session = await getWasteAdminSession();

  if (!session || session.tenantSlug !== tenantSlug) {
    throw new WasteAccessError("Admin authentication is required.", 401);
  }

  return session;
}

export async function requireWasteAdminRoleAccess(
  tenantSlug: string,
  allowedRoles: Array<WasteAdminSession["role"]>,
) {
  const session = await requireWasteAdminApiAccess(tenantSlug);

  if (!allowedRoles.includes(session.role)) {
    throw new WasteAccessError("You do not have permission for that admin action.", 403);
  }

  return session;
}

export async function requireWastePortalApiAccess(tenantSlug: string) {
  const session = await getWastePortalSession();

  if (!session || session.tenantSlug !== tenantSlug) {
    throw new WasteAccessError("Portal access is required for this request.", 401);
  }

  return session;
}
