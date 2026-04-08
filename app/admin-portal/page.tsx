import { redirect } from "next/navigation";

export default function LegacyAdminPortalPage() {
  redirect("/ops/dashboard");
}
