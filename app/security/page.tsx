import { redirect } from "next/navigation";

export default function SecurityPage() {
  redirect("/ops/login?next=%2Fops%2Fdashboard");
}
