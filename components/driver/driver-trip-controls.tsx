"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookingStatus } from "@/types/domain";

const statusActions: Array<{ label: string; status: BookingStatus; tone: "primary" | "secondary" | "ghost" }> = [
  { label: "Head to pickup", status: "CHAUFFEUR_EN_ROUTE", tone: "primary" },
  { label: "Mark arrived", status: "ARRIVED", tone: "primary" },
  { label: "Start trip", status: "IN_PROGRESS", tone: "secondary" },
  { label: "Complete trip", status: "COMPLETED", tone: "ghost" },
];

interface DriverTripControlsProps {
  bookingId: string;
  currentStatus: BookingStatus;
}

export function DriverTripControls({ bookingId, currentStatus }: DriverTripControlsProps) {
  const router = useRouter();
  const [status, setStatus] = useState<BookingStatus>(currentStatus);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const nextActions = useMemo(
    () =>
      statusActions.filter((action) => {
        if (status === "CONFIRMED" || status === "ASSIGNED") {
          return action.status === "CHAUFFEUR_EN_ROUTE";
        }
        if (status === "CHAUFFEUR_EN_ROUTE") {
          return action.status === "ARRIVED";
        }
        if (status === "ARRIVED") {
          return action.status === "IN_PROGRESS";
        }
        if (status === "IN_PROGRESS" || status === "TRIP_IN_PROGRESS") {
          return action.status === "COMPLETED";
        }
        return false;
      }),
    [status],
  );

  function updateStatus(nextStatus: BookingStatus) {
    setMessage(null);

    startTransition(async () => {
      try {
        const response = await fetch(`/api/bookings/${bookingId}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
        const data = (await response.json()) as { booking?: { status: BookingStatus } };

        if (!response.ok || !data.booking) {
          throw new Error("Unable to update trip status");
        }

        setStatus(data.booking.status);
        setMessage(`Trip updated to ${data.booking.status.replaceAll("_", " ").toLowerCase()}.`);
        router.refresh();
      } catch {
        setMessage("Unable to update trip status right now.");
      }
    });
  }

  return (
    <div className="stack">
      <div className="actions">
        {nextActions.length > 0 ? (
          nextActions.map((action) => (
            <button
              key={action.status}
              className={action.tone === "primary" ? "button" : action.tone === "secondary" ? "button-secondary" : "button-ghost"}
              type="button"
              onClick={() => updateStatus(action.status)}
              disabled={isPending}
            >
              {isPending ? "Updating..." : action.label}
            </button>
          ))
        ) : (
          <span className="pill">{status.replaceAll("_", " ")}</span>
        )}
      </div>
      {message ? <div className="inline-note success">{message}</div> : null}
    </div>
  );
}
