import { NextResponse } from "next/server";
import { deleteBookingAdmin, updateBookingAdmin } from "@/lib/waste-store";
import { BookingStatus, InvoiceStatus } from "@/lib/waste-platform";
import { requireWasteAdminRoleAccess, WasteAccessError } from "@/lib/waste-session";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      tenantSlug: string;
      bookingId: string;
      status: BookingStatus;
      invoiceStatus?: InvoiceStatus;
      driverName?: string;
      assignedDriverId?: string;
      assignedTruckId?: string;
    };
    const session = await requireWasteAdminRoleAccess(payload.tenantSlug, ["COMPANY_ADMIN", "DISPATCHER", "OFFICE_STAFF", "BILLING"]);

    const booking = await updateBookingAdmin({
      ...payload,
      actor: {
        userId: session.userId,
        email: session.email,
        role: session.role,
      },
    });
    return NextResponse.json({ booking });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update booking" },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const payload = (await request.json()) as { tenantSlug: string; bookingId: string };
    await requireWasteAdminRoleAccess(payload.tenantSlug, ["COMPANY_ADMIN", "DISPATCHER"]);
    const booking = await deleteBookingAdmin(payload.tenantSlug, payload.bookingId);
    return NextResponse.json({ booking });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to delete booking" },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
