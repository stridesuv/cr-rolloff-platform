import { NextResponse } from "next/server";
import { updateContainerAdmin } from "@/lib/waste-store";
import { ContainerStatus } from "@/lib/waste-platform";
import { requireWasteAdminRoleAccess, WasteAccessError } from "@/lib/waste-session";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      tenantSlug: string;
      containerId: string;
      status: ContainerStatus;
    };
    await requireWasteAdminRoleAccess(payload.tenantSlug, ["COMPANY_ADMIN", "DISPATCHER"]);

    const container = await updateContainerAdmin(payload);
    return NextResponse.json({ container });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update container" },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
