import { OpsFooterBand, OpsHeader, PageHero, SectionCard, SummaryList } from "@/components/waste/platform-ui";
import { SupabasePasswordRecoveryForm } from "@/components/waste/account-tools";

export const dynamic = "force-dynamic";

export default function OpsResetPasswordPage() {
  return (
    <main className="platform-root">
      <OpsHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Office recovery"
          title="Create a new password for internal operations."
          description="Use the recovery link from your email to finish the Supabase password reset and get back into dispatch, billing, and driver operations."
        />

        <div className="content-grid">
          <SupabasePasswordRecoveryForm />

          <SectionCard eyebrow="Security" title="Recovery reminders">
            <SummaryList
              items={[
                "Use a strong password that is only used for office operations.",
                "The recovery email must be opened from the same device and browser you use to finish the reset.",
                "After saving your new password, sign in again from ops login.",
              ]}
            />
          </SectionCard>
        </div>
      </div>
      <OpsFooterBand />
    </main>
  );
}
