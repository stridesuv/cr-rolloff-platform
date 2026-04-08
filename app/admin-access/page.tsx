import { redirect } from "next/navigation";

export default async function LegacyAdminAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  const params = await searchParams;
  const next = new URLSearchParams();

  if (params.email) {
    next.set("email", params.email);
  }

  if (params.next) {
    next.set("next", params.next.startsWith("/ops") ? params.next : `/ops${params.next}`);
  }

  redirect(next.toString() ? `/ops/login?${next.toString()}` : "/ops/login");
}
