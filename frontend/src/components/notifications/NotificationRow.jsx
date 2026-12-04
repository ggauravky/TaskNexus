import { Loader2 } from "lucide-react";

const formattedTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

const NotificationRow = ({ notification, pending = false, onOpen }) => {
  const unread = notification.status === "unread";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => onOpen(notification)}
      className={`notification-row ${unread ? "is-unread" : ""}`}
      aria-label={`${unread ? "Unread notification" : "Notification"}: ${notification.content?.title || "Update"}`}
    >
      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <span className="min-w-0 break-words text-sm font-medium text-[var(--tn-text)] [overflow-wrap:anywhere]">
            {notification.content?.title || "TaskNexus update"}
          </span>
          <span className="shrink-0 text-xs text-[var(--tn-text-muted)]">
            {formattedTime(notification.created_at)}
          </span>
        </span>
        {notification.content?.message ? (
          <span className="mt-1 line-clamp-2 block text-xs leading-5 text-[#a4a8b0]">
            {notification.content.message}
          </span>
        ) : null}
        {unread ? (
          <span className="mt-1 block text-xs font-medium text-[var(--tn-accent-hover)]">
            Unread
          </span>
        ) : null}
      </span>
      {pending ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--tn-accent-hover)] motion-safe:animate-spin" aria-label="Opening notification" /> : null}
    </button>
  );
};

export default NotificationRow;

