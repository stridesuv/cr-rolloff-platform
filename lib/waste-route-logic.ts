import type { StaffRole } from "@/lib/waste-platform";
import type { WasteAccessError } from "@/lib/waste-session";

type AdminSessionRole = "COMPANY_ADMIN" | "DISPATCHER" | "OFFICE_STAFF" | "BILLING" | "DRIVER";

type AdminSessionLoginPayload = {
  tenantSlug: string;
  email: string;
  password: string;
  nextPath?: string;
};

type AdminSessionRecord = {
  tenantSlug: string;
  userId: string;
  email: string;
  role: AdminSessionRole;
};

type AdminSessionLoginDeps = {
  enforceRateLimit(key: string, limit: number, windowMs: number): { success: boolean };
  authenticateTenantAdmin(
    tenantSlug: string,
    email: string,
    password: string,
  ): Promise<AdminSessionRecord | null>;
};

type OrderActionPayload =
  | {
      action: "MESSAGE";
      tenantSlug: string;
      orderId: string;
      audience: "INTERNAL" | "DISPATCH" | "DRIVER" | "CUSTOMER";
      body: string;
      channel?: "EMAIL" | "SMS";
    }
  | {
      action: "OFFER";
      tenantSlug: string;
      orderId: string;
      amount: number;
      expiresAt?: string;
      message: string;
      channel?: "EMAIL" | "SMS";
    }
  | {
      action: "SEND_INVOICE";
      tenantSlug: string;
      orderId: string;
      channel?: "EMAIL" | "SMS";
    }
  | {
      action: "ASSIGN";
      tenantSlug: string;
      orderId: string;
      assignedDriverId?: string | null;
      assignedTruckId?: string | null;
      dispatchNow?: boolean;
      note?: string;
    }
  | {
      action: "EXCEPTION";
      tenantSlug: string;
      orderId: string;
      code: "BLOCKED_ACCESS" | "DRY_RUN" | "CONTAMINATION" | "NEED_SWAP" | "NEED_RELOCATE" | "CUSTOMER_DELAY" | "OTHER";
      message: string;
    }
  | {
      action: "RESOLVE_EXCEPTION";
      tenantSlug: string;
      orderId: string;
      nextStatus?: "SCHEDULED" | "ACTIVE_RENTAL" | "PICKUP_REQUESTED" | "COMPLETED";
      message?: string;
    }
  | {
      action: "SEND_CHECKLIST";
      tenantSlug: string;
      orderId: string;
      channel?: "EMAIL" | "SMS";
    };

type OrderActionSession = {
  userId: string;
  email: string;
  role: AdminSessionRole;
};

type DriverBookingUpdatePayload =
  | {
      action: "STATUS";
      tenantSlug: string;
      bookingId: string;
      status: "SCHEDULED" | "DELIVERED" | "PICKUP_REQUESTED" | "COMPLETED";
      note?: string;
    }
  | {
      action: "EXCEPTION";
      tenantSlug: string;
      bookingId: string;
      code: "BLOCKED_ACCESS" | "DRY_RUN" | "CONTAMINATION" | "NEED_SWAP" | "NEED_RELOCATE" | "CUSTOMER_DELAY" | "OTHER";
      note: string;
    };

type DriverBookingSession = {
  userId: string;
  email: string;
  role: AdminSessionRole;
};

type DriverBookingUpdateDeps = {
  updateDriverBooking(input: {
    tenantSlug: string;
    bookingId: string;
    status: "SCHEDULED" | "DELIVERED" | "PICKUP_REQUESTED" | "COMPLETED";
    note?: string;
    actorUserId: string;
    actorRole: StaffRole;
  }): Promise<unknown>;
  createException(input: {
    tenantSlug: string;
    orderId: string;
    code: "BLOCKED_ACCESS" | "DRY_RUN" | "CONTAMINATION" | "NEED_SWAP" | "NEED_RELOCATE" | "CUSTOMER_DELAY" | "OTHER";
    message: string;
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
      staffRole: StaffRole;
    };
  }): Promise<unknown>;
};

type OrderActionDeps = {
  createMessage(input: {
    tenantSlug: string;
    orderId: string;
    audience: "INTERNAL" | "DISPATCH" | "DRIVER" | "CUSTOMER";
    body: string;
    channel?: "EMAIL" | "SMS";
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
  createOffer(input: {
    tenantSlug: string;
    orderId: string;
    amount: number;
    expiresAt?: string;
    message: string;
    channel?: "EMAIL" | "SMS";
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
  sendInvoice(input: {
    tenantSlug: string;
    orderId: string;
    channel?: "EMAIL" | "SMS";
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
  assignWorkspace(input: {
    tenantSlug: string;
    orderId: string;
    assignedDriverId: string | null;
    assignedTruckId: string | null;
    dispatchNow: boolean;
    note?: string;
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
  createException(input: {
    tenantSlug: string;
    orderId: string;
    code: "BLOCKED_ACCESS" | "DRY_RUN" | "CONTAMINATION" | "NEED_SWAP" | "NEED_RELOCATE" | "CUSTOMER_DELAY" | "OTHER";
    message: string;
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
      staffRole: StaffRole;
    };
  }): Promise<unknown>;
  resolveException(input: {
    tenantSlug: string;
    orderId: string;
    nextStatus?: "SCHEDULED" | "ACTIVE_RENTAL" | "PICKUP_REQUESTED" | "COMPLETED";
    message?: string;
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
  sendChecklist(input: {
    tenantSlug: string;
    orderId: string;
    channel?: "EMAIL" | "SMS";
    actor: {
      userId: string;
      email: string;
      role: AdminSessionRole;
    };
  }): Promise<unknown>;
};

export function resolveAdminSessionNext(role: AdminSessionRole, nextPath?: string) {
  return role === "DRIVER" ? "/ops/driver-mobile" : nextPath || "/ops/dashboard";
}

export async function startAdminSession(payload: AdminSessionLoginPayload, deps: AdminSessionLoginDeps) {
  const limiter = deps.enforceRateLimit(
    `waste-admin:${payload.tenantSlug}:${payload.email.toLowerCase()}`,
    5,
    1000 * 60 * 10,
  );

  if (!limiter.success) {
    throw new Error("Too many admin sign-in attempts. Please wait and try again.");
  }

  const session = await deps.authenticateTenantAdmin(payload.tenantSlug, payload.email, payload.password);

  if (!session) {
    throw new Error("Invalid office credentials.");
  }

  return {
    next: resolveAdminSessionNext(session.role, payload.nextPath),
    session,
  };
}

export async function executeOrderAction(payload: OrderActionPayload, session: OrderActionSession, deps: OrderActionDeps) {
  const actor = {
    userId: session.userId,
    email: session.email,
    role: session.role,
  };

  if (payload.action === "MESSAGE") {
    return deps.createMessage({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      audience: payload.audience,
      body: payload.body,
      channel: payload.channel,
      actor,
    });
  }

  if (payload.action === "OFFER") {
    return deps.createOffer({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      amount: payload.amount,
      expiresAt: payload.expiresAt,
      message: payload.message,
      channel: payload.channel,
      actor,
    });
  }

  if (payload.action === "SEND_INVOICE") {
    return deps.sendInvoice({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      channel: payload.channel,
      actor,
    });
  }

  if (payload.action === "ASSIGN") {
    return deps.assignWorkspace({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      assignedDriverId: payload.assignedDriverId ?? null,
      assignedTruckId: payload.assignedTruckId ?? null,
      dispatchNow: payload.dispatchNow ?? false,
      note: payload.note,
      actor,
    });
  }

  if (payload.action === "EXCEPTION") {
    return deps.createException({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      code: payload.code,
      message: payload.message,
      actor: {
        ...actor,
        staffRole: session.role,
      },
    });
  }

  if (payload.action === "RESOLVE_EXCEPTION") {
    return deps.resolveException({
      tenantSlug: payload.tenantSlug,
      orderId: payload.orderId,
      nextStatus: payload.nextStatus,
      message: payload.message,
      actor,
    });
  }

  return deps.sendChecklist({
    tenantSlug: payload.tenantSlug,
    orderId: payload.orderId,
    channel: payload.channel,
    actor,
  });
}

export async function executeDriverBookingUpdate(
  payload: DriverBookingUpdatePayload,
  session: DriverBookingSession,
  deps: DriverBookingUpdateDeps,
) {
  if (payload.action === "STATUS") {
    return deps.updateDriverBooking({
      tenantSlug: payload.tenantSlug,
      bookingId: payload.bookingId,
      status: payload.status,
      note: payload.note,
      actorUserId: session.userId,
      actorRole: session.role,
    });
  }

  return deps.createException({
    tenantSlug: payload.tenantSlug,
    orderId: payload.bookingId,
    code: payload.code,
    message: payload.note,
    actor: {
      userId: session.userId,
      email: session.email,
      role: session.role,
      staffRole: session.role,
    },
  });
}

export function driverRouteErrorStatus(error: unknown) {
  return error instanceof Error && error.name === "WasteAccessError"
    ? (error as WasteAccessError).status
    : 400;
}
