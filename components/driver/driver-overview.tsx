import Link from "next/link";
import { DriverAvailabilityToggle } from "@/components/driver/driver-availability-toggle";
import { bookings, drivers, vehicles } from "@/lib/data/demo";
import { StatusPill } from "@/components/shared/status-pill";

export function DriverOverview() {
  const driver = drivers[0];
  const assignedVehicle = vehicles.find((vehicle) => vehicle.id === driver.vehicleId);
  const activeBooking = bookings.find((booking) => booking.driverId === driver.id) ?? bookings[0];

  return (
    <div className="stack">
      <div className="panel">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Chauffeur</div>
            <h2>{driver.user.name}</h2>
          </div>
          <span className="status-pill" data-tone="success">
            {driver.availability}
          </span>
        </div>
        <div className="detail-list">
          <div className="detail-row">
            <span>Assigned vehicle</span>
            <strong>{assignedVehicle?.label}</strong>
          </div>
          <div className="detail-row">
            <span>Current location</span>
            <strong>{driver.currentLocation}</strong>
          </div>
          <div className="detail-row">
            <span>Rating</span>
            <strong>{driver.rating.toFixed(2)}</strong>
          </div>
          <div className="detail-row">
            <span>Completed trips</span>
            <strong>{driver.completedTrips}</strong>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Current assignment</div>
            <h3>Pickup routing and rider notes</h3>
          </div>
          <StatusPill status={activeBooking.status} />
        </div>
        <div className="detail-list">
          <div className="detail-row">
            <span>Pickup</span>
            <strong>{activeBooking.pickup}</strong>
          </div>
          <div className="detail-row">
            <span>Dropoff</span>
            <strong>{activeBooking.dropoff}</strong>
          </div>
          <div className="detail-row">
            <span>Notes</span>
            <strong>{activeBooking.notes}</strong>
          </div>
        </div>
        <div className="actions">
          <Link href={`/driver/jobs/${activeBooking.id}`} className="button">
            Open trip controls
          </Link>
        </div>
        <DriverAvailabilityToggle />
      </div>
    </div>
  );
}
