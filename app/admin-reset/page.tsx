import { FooterBand, PageHero, PlatformHeader, SectionCard, SummaryList } from "@/components/waste/platform-ui";
import { AdminPasswordResetForm } from "@/components/waste/account-tools";

export const dynamic = "force-dynamic";

export default async function AdminResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="platform-root">
      <PlatformHeader />
      <div className="page-frame page-stack">
        <PageHero
          eyebrow="Admin recovery"
          title="Reset office access securely."
          description="Use the time-limited reset link generated from the admin access screen to create a new password for dispatch, billing, or admin staff."
        />

        <div className="content-grid">
          {token ? (
            <AdminPasswordResetForm token={token} />
          ) : (
            <SectionCard eyebrow="Reset link needed" title="Missing reset token">
              <SummaryList
                items={[
                  "Go back to admin access and request a password reset for the office email.",
                  "Use the generated reset link within 30 minutes.",
                  "After saving the new password, sign in again from admin access.",
                ]}
              />
            </SectionCard>
          )}

          <SectionCard eyebrow="Security" title="Recovery flow protections">
            <SummaryList
              items={[
                "Reset links expire automatically.",
                "Used reset links cannot be replayed.",
                "Admin sign-in and reset requests are rate limited.",
              ]}
            />
          </SectionCard>
        </div>
      </div>
      <FooterBand />
    </main>
  );
}
