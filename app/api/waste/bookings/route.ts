import { NextResponse } from "next/server";
import { z } from "zod";
import { createBookingRequest } from "@/lib/waste-store";
import { WasteMaterial } from "@/lib/waste-platform";
import { enforceRateLimit } from "@/lib/rate-limit";

const bookingRequestSchema = z.object({
  tenantSlug: z.string().min(1),
  requestMode: z.enum(["BOOKING", "QUOTE"]),
  fullName: z.string().min(2),
  phone: z.string().min(7),
  email: z.string().email(),
  serviceAreaId: z.string().min(1),
  sizeId: z.string().min(1),
  dropoffDate: z.string().min(8),
  pickupDate: z.string().min(8),
  serviceAddress: z.string().min(6),
  materialType: z.custom<WasteMaterial>(),
  propertyType: z.string().min(1),
  serviceSpeed: z.string().min(1),
  placement: z.string().min(1),
  accessSelections: z.array(z.string()),
  permitNote: z.string(),
  notes: z.string(),
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const parsed = bookingRequestSchema.parse({
      tenantSlug: String(formData.get("tenantSlug") ?? ""),
      requestMode: String(formData.get("requestMode") ?? "BOOKING") === "QUOTE" ? "QUOTE" : "BOOKING",
      fullName: String(formData.get("fullName") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      serviceAreaId: String(formData.get("serviceAreaId") ?? ""),
      sizeId: String(formData.get("sizeId") ?? ""),
      dropoffDate: String(formData.get("dropoffDate") ?? ""),
      pickupDate: String(formData.get("pickupDate") ?? ""),
      serviceAddress: String(formData.get("serviceAddress") ?? ""),
      materialType: String(formData.get("materialType") ?? "Mixed debris") as WasteMaterial,
      propertyType: String(formData.get("propertyType") ?? ""),
      serviceSpeed: String(formData.get("serviceSpeed") ?? ""),
      placement: String(formData.get("placement") ?? ""),
      accessSelections: formData.getAll("accessSelections").map((item) => String(item)),
      permitNote: String(formData.get("permitNote") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    });

    const limiter = enforceRateLimit(`waste-booking:${parsed.tenantSlug}:${parsed.email.toLowerCase()}`, 6, 1000 * 60 * 15);

    if (!limiter.success) {
      return NextResponse.json({ error: "Too many booking attempts. Please wait a few minutes and try again." }, { status: 429 });
    }

    const result = await createBookingRequest({
      ...parsed,
      sitePhoto: (formData.get("sitePhoto") as File | null) ?? null,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create booking request" },
      { status: 400 },
    );
  }
}
