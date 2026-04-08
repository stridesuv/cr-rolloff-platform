"use client";

import { useEffect, useMemo, useState } from "react";
import { Booking, DriverLocationSummary, DriverProfile } from "@/types/domain";

interface DispatchMapProps {
  title: string;
  subtitle: string;
  pickup: string;
  dropoff: string;
  driverName?: string;
  etaLabel?: string;
  activeDrivers?: DriverProfile[];
  activeBooking?: Booking;
  initialDriverLocation?: DriverLocationSummary | null;
}

export function DispatchMap({
  title,
  subtitle,
  pickup,
  dropoff,
  driverName,
  etaLabel = "12 min away",
  activeDrivers = [],
  activeBooking,
  initialDriverLocation = null,
}: DispatchMapProps) {
  const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY;
  const [driverLocation, setDriverLocation] = useState<DriverLocationSummary | null>(initialDriverLocation);
  const iframeSource = embedKey
    ? `https://www.google.com/maps/embed/v1/directions?key=${embedKey}&origin=${encodeURIComponent(
        pickup,
      )}&destination=${encodeURIComponent(dropoff)}&mode=driving`
    : `https://www.google.com/maps?output=embed&f=d&saddr=${encodeURIComponent(pickup)}&daddr=${encodeURIComponent(dropoff)}`;

  useEffect(() => {
    setDriverLocation(initialDriverLocation);
  }, [initialDriverLocation]);

  useEffect(() => {
    if (!activeBooking?.id) {
      return;
    }

    let active = true;

    const poll = async () => {
      try {
        const response = await fetch(`/api/bookings/${activeBooking.id}/live`, {
          cache: "no-store",
        });
        if (!response.ok) {
          return;
        }
        const data = (await response.json()) as { driverLocation?: DriverLocationSummary | null };
        if (active) {
          setDriverLocation(data.driverLocation ?? null);
        }
      } catch {
        // Ignore transient polling errors and keep the last good location.
      }
    };

    void poll();
    const interval = window.setInterval(poll, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [activeBooking?.id]);

  const driverLocationLabel = useMemo(() => {
    if (!driverLocation) {
      return "Waiting for chauffeur location";
    }

    const coords = `${driverLocation.latitude.toFixed(4)}, ${driverLocation.longitude.toFixed(4)}`;
    const stamp = new Date(driverLocation.capturedAt).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    return `${driverLocation.label ?? coords} • Updated ${stamp}`;
  }, [driverLocation]);

  return (
    <div className="panel map-panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">{title}</div>
          <h2>{subtitle}</h2>
        </div>
        {driverName ? <span className="status-pill" data-tone="accent">{driverName}</span> : null}
      </div>

      <div className="tracking-map-wrap">
        <iframe
          title={`${title} map`}
          src={iframeSource}
          className="tracking-map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="tracking-overlay top-left">
          <span className="meta">ETA</span>
          <strong>{etaLabel}</strong>
        </div>
        <div className="tracking-overlay top-right">
          <span className="meta">Route</span>
          <strong>{activeBooking?.vehicleLabel ?? "Live driver tracking"}</strong>
        </div>
        <div className="tracking-overlay bottom-left">
          <span className="meta">Pickup</span>
          <strong>{pickup}</strong>
        </div>
        <div className="tracking-overlay bottom-right">
          <span className="meta">Dropoff</span>
          <strong>{dropoff}</strong>
        </div>
        <div className="tracking-overlay live-driver-overlay">
          <span className="meta">Chauffeur live</span>
          <strong>{driverLocation ? "GPS active" : "Awaiting first check-in"}</strong>
          <span className="meta">{driverLocationLabel}</span>
        </div>
      </div>

      {activeDrivers.length ? (
        <div className="map-driver-strip">
          {activeDrivers.map((driver) => (
            <div className="map-driver-pill" key={driver.id}>
              <span className={`live-dot ${driver.availability === "ONLINE" ? "online" : ""}`} />
              <strong>{driver.user.name}</strong>
              <span className="meta">{driverLocation && driver.id === activeBooking?.driverId ? driverLocationLabel : driver.currentLocation}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
