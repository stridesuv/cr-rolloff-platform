"use client";

import { useState } from "react";

interface ShareTripCardProps {
  shareUrl: string;
  trackingCode?: string;
}

export function ShareTripCard({ shareUrl, trackingCode }: ShareTripCardProps) {
  const [message, setMessage] = useState<string | null>(null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setMessage("Tracking link copied.");
    } catch {
      setMessage("Copy failed. You can still share the link below.");
    }
  }

  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">Trusted contacts</div>
          <h3>Share this trip</h3>
        </div>
      </div>
      <p className="meta">
        Send a live tracking link to an assistant, family member, or team contact so they can monitor the chauffeur
        route without logging in.
      </p>
      <div className="share-trip-link">
        <span>{shareUrl}</span>
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={copyLink}>
          Copy tracking link
        </button>
      </div>
      <div className="detail-list">
        <div className="detail-row">
          <span>Tracking code</span>
          <strong>{trackingCode ?? "Generated automatically"}</strong>
        </div>
      </div>
      {message ? <div className="inline-note success">{message}</div> : null}
    </div>
  );
}
