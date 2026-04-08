import { BookingStatus } from "@/types/domain";

const toneByStatus: Record<BookingStatus, "accent" | "success" | "danger"> = {
  REQUESTED: "accent",
  CONFIRMED: "accent",
  ASSIGNED: "accent",
  CHAUFFEUR_EN_ROUTE: "accent",
  ARRIVED: "success",
  IN_PROGRESS: "success",
  TRIP_IN_PROGRESS: "success",
  COMPLETED: "success",
  CANCELED: "danger",
};

export function StatusPill({
  label,
  status,
}: {
  label?: string;
  status: BookingStatus;
}) {
  return (
    <span className="status-pill" data-tone={toneByStatus[status]}>
      {label ?? status.replaceAll("_", " ")}
    </span>
  );
}
