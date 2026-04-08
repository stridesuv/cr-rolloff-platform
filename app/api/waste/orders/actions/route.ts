import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assignPrismaOrderWorkspace,
  createPrismaOrderWorkspaceMessage,
  createPrismaOrderWorkspaceOffer,
  createPrismaOrderException,
  resolvePrismaOrderException,
  sendPrismaOrderReadinessChecklist,
  sendPrismaOrderInvoice,
} from "@/lib/waste-db";
import { executeOrderAction } from "@/lib/waste-route-logic";
import { requireWasteAdminRoleAccess } from "@/lib/waste-session";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("MESSAGE"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    audience: z.enum(["INTERNAL", "DISPATCH", "DRIVER", "CUSTOMER"]),
    body: z.string().min(1),
    channel: z.enum(["EMAIL", "SMS"]).optional(),
  }),
  z.object({
    action: z.literal("OFFER"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    amount: z.number().positive(),
    expiresAt: z.string().optional(),
    message: z.string().min(1),
    channel: z.enum(["EMAIL", "SMS"]).optional(),
  }),
  z.object({
    action: z.literal("SEND_INVOICE"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    channel: z.enum(["EMAIL", "SMS"]).optional(),
  }),
  z.object({
    action: z.literal("ASSIGN"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    assignedDriverId: z.string().optional().nullable(),
    assignedTruckId: z.string().optional().nullable(),
    dispatchNow: z.boolean().optional(),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal("EXCEPTION"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    code: z.enum(["BLOCKED_ACCESS", "DRY_RUN", "CONTAMINATION", "NEED_SWAP", "NEED_RELOCATE", "CUSTOMER_DELAY", "OTHER"]),
    message: z.string().min(1),
  }),
  z.object({
    action: z.literal("RESOLVE_EXCEPTION"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    nextStatus: z.enum(["SCHEDULED", "ACTIVE_RENTAL", "PICKUP_REQUESTED", "COMPLETED"]).optional(),
    message: z.string().optional(),
  }),
  z.object({
    action: z.literal("SEND_CHECKLIST"),
    tenantSlug: z.string().min(1),
    orderId: z.string().min(1),
    channel: z.enum(["EMAIL", "SMS"]).optional(),
  }),
]);

export async function POST(request: Request) {
  try {
    const payload = actionSchema.parse(await request.json());
    const session = await requireWasteAdminRoleAccess(payload.tenantSlug, [
      "COMPANY_ADMIN",
      "DISPATCHER",
      "OFFICE_STAFF",
      "BILLING",
    ]);
    const detail = await executeOrderAction(payload, session, {
      createMessage: createPrismaOrderWorkspaceMessage,
      createOffer: createPrismaOrderWorkspaceOffer,
      sendInvoice: sendPrismaOrderInvoice,
      assignWorkspace: assignPrismaOrderWorkspace,
      createException: createPrismaOrderException,
      resolveException: resolvePrismaOrderException,
      sendChecklist: sendPrismaOrderReadinessChecklist,
    });

    return NextResponse.json({ ok: true, detail });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save that order action." },
      { status: 400 },
    );
  }
}
