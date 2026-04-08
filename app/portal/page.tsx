import { redirect } from "next/navigation";
import { getWastePortalSession } from "@/lib/waste-session";

export default async function PortalPage() {
  const session = await getWastePortalSession();

  if (!session?.tenantSlug) {
    redirect("/portal-access");
  }

  redirect(`/t/${session.tenantSlug}/portal`);
}
