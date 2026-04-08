"use client";

import { useEffect, useState } from "react";

interface LiveLocationPublisherProps {
  bookingId: string;
}

export function LiveLocationPublisher({ bookingId }: LiveLocationPublisherProps) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState<string>("Location sharing is off.");

  useEffect(() => {
    if (!enabled || typeof navigator === "undefined" || !navigator.geolocation) {
      return;
    }

    let active = true;

    const publish = () => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            await fetch("/api/driver/location", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                bookingId,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                heading: position.coords.heading ?? undefined,
                speedMph:
                  typeof position.coords.speed === "number" && !Number.isNaN(position.coords.speed)
                    ? position.coords.speed * 2.23694
                    : undefined,
                accuracyMeters: position.coords.accuracy,
              }),
            });

            if (active) {
              setMessage(
                `Live GPS active • ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
              );
            }
          } catch {
            if (active) {
              setMessage("Unable to send your location to StRide dispatch right now.");
            }
          }
        },
        () => {
          if (active) {
            setMessage("Allow location access to share live chauffeur positioning.");
            setEnabled(false);
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 10000,
        },
      );
    };

    publish();
    const interval = window.setInterval(publish, 15000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [bookingId, enabled]);

  return (
    <div className="inline-note">
      <div className="inline-actions">
        <button type="button" className={enabled ? "button-secondary" : "button"} onClick={() => setEnabled((value) => !value)}>
          {enabled ? "Pause live location" : "Enable live location"}
        </button>
      </div>
      <span>{message}</span>
    </div>
  );
}
