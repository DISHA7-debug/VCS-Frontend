import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "../hooks/queries/useNotificationQueries";
import { useRealtimeNotifications } from "../hooks/useRealtimeNotifications";
import { formatRelativeTime } from "../lib/format";
import { getOwnerUsername } from "../types/api";
import { Badge, Button } from "./ui/Primitives";

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useRealtimeNotifications();
  const notificationsQuery = useNotificationsQuery(true);
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();

  const items = notificationsQuery.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div className="rs-user-menu-wrap" ref={wrapRef}>
      <button
        type="button"
        className="rs-btn rs-btn-sm"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
        }
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>Alerts</span>
        {unreadCount > 0 ? <Badge variant="info">{unreadCount}</Badge> : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="rs-user-dropdown"
          style={{ width: "min(320px, 90vw)", padding: 10 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "4px 6px 8px",
              borderBottom: "1px solid var(--rs-border)",
              marginBottom: 6,
            }}
          >
            <strong style={{ fontSize: 13 }}>Notifications</strong>
            {unreadCount > 0 ? (
              <Button
                size="sm"
                loading={markAllMutation.isPending}
                onClick={() => void markAllMutation.mutateAsync()}
              >
                Mark all read
              </Button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p
              style={{
                margin: 0,
                padding: "12px 6px",
                fontSize: 13,
                color: "var(--rs-text-muted)",
              }}
            >
              You are all caught up.
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                maxHeight: 280,
                overflowY: "auto",
              }}
            >
              {items.map((item) => {
                const actorName = item.actor ? getOwnerUsername(item.actor) : null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="rs-dropdown-item"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 2,
                      opacity: item.readAt ? 0.72 : 1,
                    }}
                    onClick={() => {
                      if (!item.readAt) {
                        void markReadMutation.mutateAsync(item.id);
                      }
                      setOpen(false);
                      if (item.link.startsWith("/")) {
                        navigate(item.link);
                      }
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: item.readAt ? 500 : 700 }}>
                      {actorName ? `@${actorName} · ` : ""}
                      {item.title}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--rs-text-muted)" }}>
                      {formatRelativeTime(item.createdAt)}
                      {!item.readAt ? " · Unread" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
