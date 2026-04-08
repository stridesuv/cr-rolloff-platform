import { NextResponse } from "next/server";
import { updatePortalCustomerProfile, updatePortalCustomerPhoto, clearPortalCustomerPhoto } from "@/lib/waste-store";
import { requireWastePortalApiAccess, WasteAccessError } from "@/lib/waste-session";

const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 4 * 1024 * 1024;

export async function PATCH(request: Request) {
  try {
    const payload = (await request.json()) as {
      tenantSlug: string;
      name: string;
      company?: string;
      email: string;
      phone: string;
      notificationPreferences?: {
        bookingEmails?: boolean;
        smsUpdates?: boolean;
        invoiceReminders?: boolean;
      };
    };
    const session = await requireWastePortalApiAccess(payload.tenantSlug);
    const customer = await updatePortalCustomerProfile(payload.tenantSlug, session.customerId, {
      name: payload.name,
      company: payload.company,
      email: payload.email,
      phone: payload.phone,
      notificationPreferences: {
        bookingEmails: Boolean(payload.notificationPreferences?.bookingEmails),
        smsUpdates: Boolean(payload.notificationPreferences?.smsUpdates),
        invoiceReminders: Boolean(payload.notificationPreferences?.invoiceReminders),
      },
    });

    return NextResponse.json({ customer });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update that customer profile." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const tenantSlug = String(formData.get("tenantSlug") ?? "");
    const file = formData.get("file");
    const session = await requireWastePortalApiAccess(tenantSlug);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select a profile image to upload." }, { status: 400 });
    }

    if (!ACCEPTED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Use a JPG, PNG, or WebP profile image." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Keep profile images under 4MB." }, { status: 400 });
    }

    const url = await updatePortalCustomerPhoto(tenantSlug, session.customerId, file);
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to upload that profile image." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantSlug = searchParams.get("tenantSlug") ?? "";
    const session = await requireWastePortalApiAccess(tenantSlug);
    await clearPortalCustomerPhoto(tenantSlug, session.customerId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to clear that profile image." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
