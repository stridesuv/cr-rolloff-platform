import { redirect } from "next/navigation";

export default function OnboardingRolePage() {
  redirect("/auth/sign-up");
}
