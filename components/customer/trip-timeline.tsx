import { TripEvent } from "@/types/domain";

export function TripTimeline({ events }: { events: TripEvent[] }) {
  return (
    <div className="timeline">
      {events.map((event) => (
        <div className="timeline-item" key={`${event.status}-${event.timestamp}`}>
          <div className="split-line">
            <strong>{event.label}</strong>
            <span className="meta">{new Date(event.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
          </div>
          <div className="meta">{event.status.replaceAll("_", " ")}</div>
          {event.notes ? <div className="meta">{event.notes}</div> : null}
        </div>
      ))}
    </div>
  );
}
