"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { DriverProfile } from "@/types/domain";
import { vehicles } from "@/lib/data/demo";

interface DriverShowcaseProps {
  drivers: DriverProfile[];
  preferredDriverId?: string | null;
  onSelectDriver?: (driverId: string) => void;
}

export function DriverShowcase({ drivers, preferredDriverId, onSelectDriver }: DriverShowcaseProps) {
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);

  const selectedDriver = useMemo(
    () => drivers.find((driver) => driver.id === selectedDriverId) ?? null,
    [selectedDriverId],
  );
  const selectedVehicle = selectedDriver ? vehicles.find((entry) => entry.id === selectedDriver.vehicleId) : null;

  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Chauffeurs</div>
          <h2>Tap any chauffeur to view the full profile before booking</h2>
        </div>
      </div>
      <div className="driver-showcase-grid">
        {drivers.length ? (
          drivers.map((driver) => {
            const vehicle = vehicles.find((entry) => entry.id === driver.vehicleId);

            return (
              <button
                className={`driver-showcase-card driver-showcase-button ${preferredDriverId === driver.id ? "selected" : ""}`}
                key={driver.id}
                type="button"
                onClick={() => setSelectedDriverId(driver.id)}
              >
                <div className="driver-head">
                  {driver.photoUrl ? (
                    <Image
                      src={driver.photoUrl}
                      alt={driver.user.name}
                      width={88}
                      height={88}
                      className="driver-avatar"
                    />
                  ) : null}
                  <div>
                    <strong>{driver.user.name}</strong>
                    <div className="meta">
                      {driver.rating.toFixed(2)} rating score • {driver.completedTrips} trips
                    </div>
                    <div className="meta">{vehicle?.label ?? "StRide chauffeur"}</div>
                  </div>
                </div>
                <p className="meta">{driver.bio ?? "Professional chauffeur available through the StRide directory."}</p>
                <div className="tracking-summary-stats">
                  <div className="tracking-stat">
                    <span className="meta">Rating</span>
                    <strong>{driver.rating.toFixed(2)}</strong>
                  </div>
                  <div className="tracking-stat">
                    <span className="meta">Trips</span>
                    <strong>{driver.completedTrips}</strong>
                  </div>
                </div>
                <div className="tag-row">
                  {driver.specialties?.map((specialty) => (
                    <span className="chip" key={specialty}>
                      {specialty}
                    </span>
                  ))}
                </div>
                <div className="meta">Languages: {driver.languages?.join(", ") ?? "English"}</div>
                <span className="pill">{preferredDriverId === driver.id ? "Preferred chauffeur" : "View full profile"}</span>
              </button>
            );
          })
        ) : (
          <div className="inline-note">
            <strong>No chauffeur profiles published yet</strong>
            <span>Once the StRide chauffeur directory is active, preferred chauffeur profiles will appear here.</span>
          </div>
        )}
      </div>

      {selectedDriver ? (
        <div className="driver-modal-backdrop" role="presentation" onClick={() => setSelectedDriverId(null)}>
          <div
            className="driver-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedDriver.user.name} profile`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="section-heading">
              <div>
                <div className="eyebrow">Chauffeur profile</div>
                <h3>{selectedDriver.user.name}</h3>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setSelectedDriverId(null)}
                aria-label="Close profile"
              >
                <X size={18} />
              </button>
            </div>

            <div className="driver-profile-card">
              <div className="driver-profile-head">
                {selectedDriver.photoUrl ? (
                  <Image
                    src={selectedDriver.photoUrl}
                    alt={selectedDriver.user.name}
                    width={108}
                    height={108}
                    className="driver-avatar"
                  />
                ) : null}
                <div className="driver-profile-copy">
                  <strong>{selectedDriver.user.name}</strong>
                  <span className="meta">
                    {selectedDriver.rating.toFixed(2)} rating • {selectedDriver.completedTrips} completed trips
                  </span>
                  <span className="meta">{selectedVehicle?.label ?? "Assigned StRide vehicle"}</span>
                  <span className="meta">{selectedDriver.currentLocation}</span>
                </div>
              </div>

              <p className="meta">{selectedDriver.bio}</p>

              <div className="tracking-summary-stats">
                <div className="tracking-stat">
                  <span className="meta">Rating</span>
                  <strong>{selectedDriver.rating.toFixed(2)}</strong>
                </div>
                <div className="tracking-stat">
                  <span className="meta">Trips</span>
                  <strong>{selectedDriver.completedTrips}</strong>
                </div>
                <div className="tracking-stat">
                  <span className="meta">Availability</span>
                  <strong>{selectedDriver.availability}</strong>
                </div>
              </div>

              <div className="tag-row">
                {selectedDriver.specialties?.map((specialty) => (
                  <span className="chip" key={specialty}>
                    {specialty}
                  </span>
                ))}
              </div>

              <div className="detail-list">
                <div className="detail-row">
                  <span>Languages</span>
                  <strong>{selectedDriver.languages?.join(", ") ?? "English"}</strong>
                </div>
                <div className="detail-row">
                  <span>Vehicle</span>
                  <strong>{selectedVehicle?.label ?? "StRide vehicle"}</strong>
                </div>
                <div className="detail-row">
                  <span>Best for</span>
                  <strong>{selectedVehicle?.summary ?? "Premium executive service"}</strong>
                </div>
              </div>

              <div className="actions">
                <button
                  className="button"
                  type="button"
                  onClick={() => {
                    onSelectDriver?.(selectedDriver.id);
                    setSelectedDriverId(null);
                  }}
                >
                  Select this chauffeur preference
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
