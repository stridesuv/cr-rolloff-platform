import { NotificationSummary } from "@/types/domain";

export function NotificationsPanel({
  title,
  eyebrow,
  notifications,
  emptyLabel,
}: {
  title: string;
  eyebrow: string;
  notifications: NotificationSummary[];
  emptyLabel: string;
}) {
  return (
    <div className="panel">
      <div className="section-heading">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h3>{title}</h3>
        </div>
      </div>
      <div className="stack">
        {notifications.length ? (
          notifications.map((notification) => (
            <div key={notification.id} className="ride-tile">
              <div className="split-line">
                <strong>{notification.title}</strong>
                <span className="meta">
                  {notification.sentAt
                    ? new Date(notification.sentAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })
                    : "Queued"}
                </span>
              </div>
              <p className="meta">{notification.body}</p>
            </div>
          ))
        ) : (
          <div className="inline-note">
            <strong>No alerts yet</strong>
            <span>{emptyLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
