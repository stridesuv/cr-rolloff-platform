import { NextResponse } from "next/server";
import { createPrismaDocumentUpload } from "@/lib/waste-db";
import {
  requireWasteAdminRoleAccess,
  requireWastePortalApiAccess,
  WasteAccessError,
} from "@/lib/waste-session";

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
]);

const MAX_FILE_SIZE = 8 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const tenantSlug = String(formData.get("tenantSlug") ?? "");
    const title = String(formData.get("title") ?? "");
    const orderId = String(formData.get("orderId") ?? "") || undefined;
    const invoiceId = String(formData.get("invoiceId") ?? "") || undefined;
    const customerId = String(formData.get("customerId") ?? "") || undefined;
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select a document to upload." }, { status: 400 });
    }

    if (!ACCEPTED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Use PDF, TXT, JPG, PNG, or WebP files." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Keep uploads under 8MB." }, { status: 400 });
    }

    try {
      const adminSession = await requireWasteAdminRoleAccess(tenantSlug, [
        "COMPANY_ADMIN",
        "DISPATCHER",
        "OFFICE_STAFF",
        "BILLING",
      ]);
      const document = await createPrismaDocumentUpload({
        tenantSlug,
        title,
        file,
        orderId,
        invoiceId,
        customerId,
        actorUserId: adminSession.userId,
        actorEmail: adminSession.email,
      });

      return NextResponse.json({ document });
    } catch (error) {
      if (!(error instanceof WasteAccessError) || error.status !== 401) {
        throw error;
      }
    }

    const portalSession = await requireWastePortalApiAccess(tenantSlug);
    const document = await createPrismaDocumentUpload({
      tenantSlug,
      title,
      file,
      customerId: portalSession.customerId,
    });

    return NextResponse.json({ document });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to upload that document." },
      { status: error instanceof WasteAccessError ? error.status : 400 },
    );
  }
}
