import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  STRIDE_SESSION_EMAIL_COOKIE,
  STRIDE_SESSION_ROLE_COOKIE,
  STRIDE_SESSION_USER_COOKIE,
} from "@/lib/server-session";
import { UserRole } from "@/types/domain";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

type GoogleTokenInfo = {
  aud?: string;
  email?: string;
  email_verified?: string;
  given_name?: string;
  family_name?: string;
  name?: string;
};

type AuthUser = {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  passwordHash?: string | null;
};

function toLegacyRole(roleKey?: string | null): UserRole {
  switch (roleKey) {
    case "driver":
      return "DRIVER";
    case "admin_owner":
    case "dispatcher":
      return "ADMIN";
    case "security":
      return "SECURITY";
    default:
      return "CUSTOMER";
  }
}

function mapAuthUser(user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  passwordHash?: string | null;
  role?: { key: string } | null;
}): AuthUser {
  const fullName = `${user.firstName} ${user.lastName}`.trim() || user.email;
  return {
    id: user.id,
    email: user.email,
    role: toLegacyRole(user.role?.key),
    fullName,
    passwordHash: user.passwordHash,
  };
}

async function ensureCustomerWorkspace() {
  let company =
    (await prisma.company.findUnique({
      where: { slug: "cr-container-service" },
      select: { id: true },
    })) ||
    (await prisma.company.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }));

  if (!company) {
    company = await prisma.company.create({
      data: {
        slug: "cr-container-service",
        name: "C&R Container Services",
        supportEmail: "dispatch@crcontainer.com",
      },
      select: { id: true },
    });
  }

  let role = await prisma.role.findFirst({
    where: { companyId: company.id, key: "customer_portal" },
    select: { id: true, key: true },
  });

  if (!role) {
    role = await prisma.role.create({
      data: {
        companyId: company.id,
        key: "customer_portal",
        label: "Customer",
        permissionsJson: ["portal:read"],
      },
      select: { id: true, key: true },
    });
  }

  return { companyId: company.id, roleId: role.id };
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) {
    return false;
  }

  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(key, "hex");
  return stored.length === derived.length && timingSafeEqual(stored, derived);
}

export function applySessionCookies(response: NextResponse, session: { userId: string; email: string; role: UserRole }) {
  const cookieOptions = {
    path: "/",
    sameSite: "lax" as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };

  response.cookies.set(STRIDE_SESSION_USER_COOKIE, session.userId, cookieOptions);
  response.cookies.set(STRIDE_SESSION_ROLE_COOKIE, session.role, cookieOptions);
  response.cookies.set(STRIDE_SESSION_EMAIL_COOKIE, session.email, cookieOptions);
}

export function clearSessionCookies(response: NextResponse) {
  const expired = { path: "/", expires: new Date(0) };
  response.cookies.set(STRIDE_SESSION_USER_COOKIE, "", expired);
  response.cookies.set(STRIDE_SESSION_ROLE_COOKIE, "", expired);
  response.cookies.set(STRIDE_SESSION_EMAIL_COOKIE, "", expired);
}

export async function authenticateUser(email: string, password: string) {
  const normalizedEmail = normalizeEmail(email);

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { role: true },
  });

  if (!user?.passwordHash) {
    return null;
  }

  if (!verifyPassword(password, user.passwordHash)) {
    return null;
  }

  return mapAuthUser(user);
}

export async function registerCustomerAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  city?: string;
  notes?: string;
}) {
  const normalizedEmail = normalizeEmail(input.email);
  const firstName = input.fullName.trim().split(" ")[0] || "Customer";
  const lastName = input.fullName.trim().split(" ").slice(1).join(" ") || "Account";
  const workspace = await ensureCustomerWorkspace();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { role: true, ownedCustomer: true },
  });

  if (existing) {
    if (toLegacyRole(existing.role?.key) !== "CUSTOMER") {
      throw new Error("An account with this email already exists.");
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        firstName,
        lastName,
        phone: input.phone.trim(),
        passwordHash: hashPassword(input.password),
        status: "ACTIVE",
      },
      include: { role: true },
    });

    if (!existing.ownedCustomer) {
      await prisma.customer.create({
        data: {
          companyId: existing.companyId,
          portalUserId: existing.id,
          customerType: "HOMEOWNER",
          firstName,
          lastName,
          email: normalizedEmail,
          phone: input.phone.trim(),
          billingNotes: input.notes?.trim(),
        },
      });
    }

    return mapAuthUser(updated);
  }

  const created = await prisma.user.create({
    data: {
      companyId: workspace.companyId,
      roleId: workspace.roleId,
      email: normalizedEmail,
      passwordHash: hashPassword(input.password),
      firstName,
      lastName,
      phone: input.phone.trim(),
      status: "ACTIVE",
    },
    include: { role: true },
  });

  await prisma.customer.create({
    data: {
      companyId: workspace.companyId,
      portalUserId: created.id,
      customerType: "HOMEOWNER",
      firstName,
      lastName,
      email: normalizedEmail,
      phone: input.phone.trim(),
      billingNotes: input.notes?.trim(),
    },
  });

  return mapAuthUser(created);
}

export async function authenticateGoogleCustomer(credential: string) {
  const googleClientId = process.env.GOOGLE_AUTH_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    throw new Error("Google sign-in is not configured.");
  }

  const tokenInfoUrl = new URL("https://oauth2.googleapis.com/tokeninfo");
  tokenInfoUrl.searchParams.set("id_token", credential);

  const response = await fetch(tokenInfoUrl.toString(), {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Google could not verify this sign-in request.");
  }

  const tokenInfo = (await response.json()) as GoogleTokenInfo;

  if (tokenInfo.aud !== googleClientId) {
    throw new Error("This Google account is not authorized for this app.");
  }

  if (!tokenInfo.email || tokenInfo.email_verified !== "true") {
    throw new Error("Please use a verified Google account.");
  }

  const email = normalizeEmail(tokenInfo.email);
  const fullName =
    tokenInfo.name?.trim() ||
    [tokenInfo.given_name?.trim(), tokenInfo.family_name?.trim()].filter(Boolean).join(" ") ||
    email.split("@")[0];
  const firstName = tokenInfo.given_name?.trim() || fullName.split(" ")[0] || "Customer";
  const lastName = tokenInfo.family_name?.trim() || fullName.split(" ").slice(1).join(" ") || "Account";
  const workspace = await ensureCustomerWorkspace();

  const existing = await prisma.user.findUnique({
    where: { email },
    include: { role: true, ownedCustomer: true },
  });

  if (existing) {
    if (toLegacyRole(existing.role?.key) !== "CUSTOMER") {
      throw new Error("This email is reserved for a protected role. Please sign in with your existing credentials.");
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        firstName,
        lastName,
        status: "ACTIVE",
      },
      include: { role: true },
    });

    if (!existing.ownedCustomer) {
      await prisma.customer.create({
        data: {
          companyId: existing.companyId,
          portalUserId: existing.id,
          customerType: "HOMEOWNER",
          firstName,
          lastName,
          email,
        },
      });
    }

    return mapAuthUser(updated);
  }

  const created = await prisma.user.create({
    data: {
      companyId: workspace.companyId,
      roleId: workspace.roleId,
      email,
      firstName,
      lastName,
      status: "ACTIVE",
    },
    include: { role: true },
  });

  await prisma.customer.create({
    data: {
      companyId: workspace.companyId,
      portalUserId: created.id,
      customerType: "HOMEOWNER",
      firstName,
      lastName,
      email,
    },
  });

  return mapAuthUser(created);
}
