"use client";

import { useEffect, useMemo, useState } from "react";
import { MapEstimate } from "@/types/domain";

interface GoogleMapPanelProps {
  pickup: string;
  dropoff: string;
  onEstimateChange: (estimate: MapEstimate) => void;
  onNormalizedRoute?: (route: {
    pickup?: string;
    dropoff?: string;
    pickupLat?: number;
    pickupLng?: number;
    dropoffLat?: number;
    dropoffLng?: number;
  }) => void;
}

export function GoogleMapPanel({ pickup, dropoff, onEstimateChange, onNormalizedRoute }: GoogleMapPanelProps) {
  const [estimate, setEstimate] = useState<MapEstimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [routeGeometry, setRouteGeometry] = useState<{
    pickupLat?: number;
    pickupLng?: number;
    dropoffLat?: number;
    dropoffLng?: number;
  }>({});

  const iframeSource = useMemo(() => {
    const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY;
    const origin =
      routeGeometry.pickupLat !== undefined && routeGeometry.pickupLng !== undefined
        ? `${routeGeometry.pickupLat},${routeGeometry.pickupLng}`
        : pickup;
    const destination =
      routeGeometry.dropoffLat !== undefined && routeGeometry.dropoffLng !== undefined
        ? `${routeGeometry.dropoffLat},${routeGeometry.dropoffLng}`
        : dropoff;

    if (embedKey) {
      return `https://www.google.com/maps/embed/v1/directions?key=${embedKey}&origin=${encodeURIComponent(
        origin,
      )}&destination=${encodeURIComponent(destination)}&mode=driving`;
    }

    return `https://www.google.com/maps?output=embed&f=d&saddr=${encodeURIComponent(pickup)}&daddr=${encodeURIComponent(dropoff)}`;
  }, [dropoff, pickup, routeGeometry]);

  useEffect(() => {
    let active = true;

    async function loadEstimate() {
      if (!pickup || !dropoff) return;
      setLoading(true);

      try {
        const response = await fetch("/api/maps/estimate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ pickup, dropoff }),
        });

        const data = (await response.json()) as {
          estimate: MapEstimate;
          normalized?: {
            pickup?: string;
            dropoff?: string;
            pickupLat?: number;
            pickupLng?: number;
            dropoffLat?: number;
            dropoffLng?: number;
          };
        };
        if (!active) return;
        setEstimate(data.estimate);
        onEstimateChange(data.estimate);
        setRouteGeometry({
          pickupLat: data.normalized?.pickupLat,
          pickupLng: data.normalized?.pickupLng,
          dropoffLat: data.normalized?.dropoffLat,
          dropoffLng: data.normalized?.dropoffLng,
        });
        onNormalizedRoute?.(data.normalized ?? {});
      } catch {
        if (!active) return;
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadEstimate();

    return () => {
      active = false;
    };
  }, [dropoff, onEstimateChange, onNormalizedRoute, pickup]);

  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Google Maps</div>
          <h2>Route map and distance-driven estimate</h2>
        </div>
      </div>
      <div className="map-frame-wrap">
        <iframe
          title="StRide route map"
          src={iframeSource}
          className="map-frame"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <div className="detail-list" style={{ marginTop: 16 }}>
        <div className="detail-row">
          <span>Route</span>
          <strong>{estimate?.routeLabel ?? `${pickup} to ${dropoff}`}</strong>
        </div>
        <div className="detail-row">
          <span>Distance</span>
          <strong>{estimate ? `${estimate.distanceMiles.toFixed(1)} miles` : loading ? "Calculating..." : "—"}</strong>
        </div>
        <div className="detail-row">
          <span>Drive time</span>
          <strong>{estimate ? `${estimate.durationMinutes} min` : loading ? "Calculating..." : "—"}</strong>
        </div>
        <div className="detail-row">
          <span>Estimate provider</span>
          <strong>{estimate?.provider === "google" ? "Google Maps" : "Estimated routing"}</strong>
        </div>
      </div>
    </div>
  );
}
