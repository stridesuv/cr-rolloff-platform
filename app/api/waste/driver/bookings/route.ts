import { NextResponse } from "next/server";
import { z } from "zod";
import { createPrismaOrderException } from "@/lib/waste-db";
import { driverRouteErrorStatus, executeDriverBookingUpdate } from "@/lib/waste-route-logic";
import { updateDriverBooking } from "@/lib/waste-store";
import { requireWasteAdminRoleAccess } from "@/lib/waste-session";

const driverUpdateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("STATUS"),
    tenantSlug: z.string().min(1),
    bookingId: z.string().min(1),
    status: z.enum(["SCHEDULED", "DELIVERED", "PICKUP_REQUESTED", "COMPLETED"]),
    note: z.string().optional(),
  }),
  z.object({
    action: z.literal("EXCEPTION"),
    tenantSlug: z.string().min(1),
    bookingId: z.string().min(1),
    code: z.enum(["BLOCKED_ACCESS", "DRY_RUN", "CONTAMINATION", "NEED_SWAP", "NEED_RELOCATE", "CUSTOMER_DELAY", "OTHER"]),
    note: z.string().min(1),
  }),
]);

export async function POST(request: Request) {
  try {
    const payload = driverUpdateSchema.parse(await request.json());
    const session = await requireWasteAdminRoleAccess(payload.tenantSlug, [
      "COMPANY_ADMIN",
      "DISPATCHER",
      "OFFICE_STAFF",
      "DRIVER",
    ]);
    const booking = await executeDriverBookingUpdate(payload, session, {
      updateDriverBooking,
      createException: createPrismaOrderException,
    });

    return NextResponse.json({ booking });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update driver stop." },
      { status: driverRouteErrorStatus(error) },
    );
  }
}
