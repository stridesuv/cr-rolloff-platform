import { NextResponse } from "next/server";
import { updatePricingAdmin } from "@/lib/waste-store";
import { requireWasteAdminRoleAccess, WasteAccessError } from "@/lib/waste-session";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as
      | {
          tenantSlug: string;
          type: "SIZE";
          sizeId: string;
          basePrice: number;
          extraDayFee: number;
          includedDays: number;
        }
      | {
          tenantSlug: string;
          type: "AREA";
          serviceAreaId: string;
          tripSurcharge: number;
          leadTime: string;
        };

    await requireWasteAdminRoleAccess(payload.tenantSlug, ["COMPANY_ADMIN", "OFFICE_STAFF", "BILLING"]);
    const tenant = await updatePricingAdmin(payload);
    return NextResponse.json({ ok: true, tenantSlug: tenant.slug });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update pricing settings." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
