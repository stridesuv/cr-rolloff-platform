import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Booking } from "@/types/domain";

const activeStatuses = new Set(["REQUESTED", "CONFIRMED", "ASSIGNED", "CHAUFFEUR_EN_ROUTE", "ARRIVED", "IN_PROGRESS", "TRIP_IN_PROGRESS"]);

export function TrackingCards({ bookings }: { bookings: Booking[] }) {
  const activeTrips = bookings.filter((booking) => activeStatuses.has(booking.status));
  const trackableTripsLeft = activeTrips.length;

  if (bookings.length === 0) {
    return (
      <div className="panel empty-state-card">
        <div className="eyebrow">Trips</div>
        <h3>No reservations yet</h3>
        <p className="meta">Your upcoming and completed rides will appear here once you place your first reservation.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="tracking-summary-card">
        <div className="tracking-summary-head">
          <Image
            src="/brand/stride-word-logo.png"
            alt="StRide word logo"
            width={180}
            height={56}
            className="card-word-logo"
          />
          <div>
            <div className="eyebrow">StRide Card</div>
            <h3>Your tracked trips</h3>
          </div>
        </div>
        <div className="tracking-summary-stats">
          <div className="tracking-stat">
            <span className="meta">Total trips</span>
            <strong>{bookings.length}</strong>
          </div>
          <div className="tracking-stat">
            <span className="meta">Trips left to track</span>
            <strong>{trackableTripsLeft}</strong>
          </div>
        </div>
      </div>

      <div className="stack">
        {bookings.map((booking) => {
          const isTrackable = activeStatuses.has(booking.status);
          return (
            <Link key={booking.id} href={`/customer/trips/${booking.id}`} className="tracking-card-link">
              <article className="tracking-card">
                <div className="tracking-card-top">
                  <Image
                    src="/brand/stride-word-logo.png"
                    alt="StRide word logo"
                    width={138}
                    height={42}
                    className="card-word-logo"
                  />
                  <span className="pill">{booking.status.replaceAll("_", " ")}</span>
                </div>
                <div className="tracking-card-body">
                  <strong>{booking.type.replaceAll("_", " ")}</strong>
                  <p className="meta">
                    {booking.pickup} to {booking.dropoff}
                  </p>
                </div>
                <div className="tracking-card-bottom">
                  <span className="meta">{isTrackable ? `${trackableTripsLeft} trip${trackableTripsLeft === 1 ? "" : "s"} left to track` : "Completed ride"}</span>
                  <strong>{isTrackable ? "Track now" : "View summary"}</strong>
                </div>
              </article>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
