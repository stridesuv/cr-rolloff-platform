import { redirect } from "next/navigation";

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ size?: string }>;
}) {
  const { size } = await searchParams;
  redirect(size ? `/t/cr-waste/book?size=${encodeURIComponent(size)}` : "/t/cr-waste/book");
}
