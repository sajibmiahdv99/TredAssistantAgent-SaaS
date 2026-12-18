import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bell, Check, CheckCheck } from "lucide-react";
import { PageHeader, Card } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  listMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/notifications.functions";
import {
  eventLabelFor,
  isUnread,
  timeAgo,
} from "@/lib/notificationsCenter";

const inboxOpts = queryOptions({
  queryKey: ["my-notifications"],
  queryFn: () => listMyNotifications(),
  refetchInterval: 30_000,
});

function NotificationsPage() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery(inboxOpts);
  const markOneFn = useServerFn(markNotificationRead);
  const markAllFn = useServerFn(markAllNotificationsRead);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-notifications"] });
    qc.invalidateQueries({ queryKey: ["unread-notif-count"] });
  };

  const markOne = useMutation({
    mutationFn: (id: string) => markOneFn({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to mark read"),
  });

  const markAll = useMutation({
    mutationFn: () => markAllFn({}),
    onSuccess: () => {
      toast.success("All notifications marked as read");
      refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to mark all read"),
  });

  const hasUnread = rows.some((r) => isUnread(r));

  return (
    <div className="mx-auto max-w-3xl p-4">
      <PageHeader
        title="Notifications"
        subtitle="Fills, alerts, warnings and digests from your trading automation"
      />

      <Card className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Inbox</h2>
            <span className="text-xs text-muted-foreground">
              latest 50, refreshes every 30s
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasUnread || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
            Mark all read
          </Button>
        </div>

        {rows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Nothing here yet — fills, price alerts and warnings will show up in
            this inbox as they happen.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {rows.map((n) => {
              const unread = isUnread(n);
              return (
                <li key={n.id} className="flex items-start gap-3 py-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      unread ? "bg-primary" : "bg-transparent"
                    }`}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={unread ? "default" : "secondary"}>
                        {eventLabelFor(n.event_type)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-sm ${
                        unread ? "font-medium" : "text-muted-foreground"
                      }`}
                    >
                      {n.title}
                    </p>
                    {n.body && (
                      <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">
                        {n.body}
                      </p>
                    )}
                  </div>
                  {unread && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      disabled={markOne.isPending}
                      onClick={() => markOne.mutate(n.id)}
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/app/notifications")({
  component: NotificationsPage,
});
