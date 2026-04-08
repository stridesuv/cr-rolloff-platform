import Image from "next/image";
import { DriverProfile, Vehicle } from "@/types/domain";

interface DriverProfileCardProps {
  driver: DriverProfile;
  vehicle?: Vehicle;
}

export function DriverProfileCard({ driver, vehicle }: DriverProfileCardProps) {
  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Chauffeur profile</div>
          <h3>{driver.user.name}</h3>
        </div>
        <span className="pill">{driver.rating.toFixed(2)} / 5.0</span>
      </div>

      <div className="driver-profile-card">
        <div className="driver-profile-head">
          {driver.photoUrl ? (
            <Image src={driver.photoUrl} alt={driver.user.name} width={92} height={92} className="driver-avatar" />
          ) : null}
          <div className="driver-profile-copy">
            <strong>{driver.user.name}</strong>
            <span className="meta">
              {driver.completedTrips} completed trips • {driver.availability.toLowerCase()}
            </span>
            <span className="meta">{vehicle?.label ?? "Assigned StRide vehicle"}</span>
          </div>
        </div>

        <p className="meta">{driver.bio}</p>

        <div className="tracking-summary-stats">
          <div className="tracking-stat">
            <span className="meta">Rating</span>
            <strong>{driver.rating.toFixed(2)}</strong>
          </div>
          <div className="tracking-stat">
            <span className="meta">Trips</span>
            <strong>{driver.completedTrips}</strong>
          </div>
          <div className="tracking-stat">
            <span className="meta">Languages</span>
            <strong>{driver.languages?.join(", ") ?? "English"}</strong>
          </div>
        </div>

        <div className="tag-row">
          {driver.specialties?.map((specialty) => (
            <span className="chip" key={specialty}>
              {specialty}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
