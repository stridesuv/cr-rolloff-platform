"use client";

import { ReactNode, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ConciergeChat } from "@/components/customer/concierge-chat";
import { DriverShowcase } from "@/components/customer/driver-showcase";
import { VehicleShowcase } from "@/components/customer/vehicle-showcase";
import { BookingForm } from "@/components/customer/booking-form";
import { CustomerProfile, DriverProfile, MembershipPlan, MembershipSubscription } from "@/types/domain";
import { drivers as fallbackDrivers } from "@/lib/data/demo";

interface BookingExperienceShellProps {
  children?: ReactNode;
  publicMode?: boolean;
  initialPickup?: string | null;
  initialDropoff?: string | null;
  customerProfile?: CustomerProfile | null;
  membershipSubscription?: MembershipSubscription | null;
  membershipPlans?: MembershipPlan[];
  driverProfiles?: DriverProfile[];
}

export function BookingExperienceShell({
  children,
  publicMode = false,
  initialPickup,
  initialDropoff,
  customerProfile,
  membershipSubscription,
  membershipPlans = [],
  driverProfiles = fallbackDrivers,
}: BookingExperienceShellProps) {
  const searchParams = useSearchParams();
  const [preferredDriverId, setPreferredDriverId] = useState<string | null>(driverProfiles[0]?.id ?? null);
  const initialVehicleId = searchParams.get("vehicle");

  const preferredDriver = useMemo(
    () => driverProfiles.find((driver) => driver.id === preferredDriverId) ?? null,
    [driverProfiles, preferredDriverId],
  );

  return (
    <>
      <section className="booking-layout">
        <BookingForm
          preferredDriver={publicMode ? null : preferredDriver}
          initialVehicleId={initialVehicleId}
          publicMode={publicMode}
          initialPickup={initialPickup}
          initialDropoff={initialDropoff}
          customerProfile={customerProfile ?? null}
          membershipSubscription={membershipSubscription ?? null}
          membershipPlans={membershipPlans}
        />
        {children}
      </section>

      <section className="section-stack" style={{ paddingBottom: 72 }}>
        <VehicleShowcase />
        <div className="grid-two">
          <DriverShowcase drivers={driverProfiles} preferredDriverId={preferredDriverId} onSelectDriver={setPreferredDriverId} />
          <ConciergeChat />
        </div>
      </section>
    </>
  );
}
