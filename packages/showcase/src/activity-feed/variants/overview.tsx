import { foldTimelineItems } from "@erbium-ui/react/timeline/core";
import {
  ActivityFeed,
  ActivityFeedContent,
  ActivityFeedDescription,
  ActivityFeedFold,
  ActivityFeedFoldContent,
  ActivityFeedFoldTrigger,
  ActivityFeedHeader,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedLink,
  ActivityFeedTime,
  ActivityFeedTitle,
} from "@erbium/ui/components/activity-feed";
import { Icon } from "@erbium/ui/components/icon";

const events = [
  {
    detail: "Too expensive",
    icon: "x",
    time: "2h ago",
    title: "Subscription canceled",
    tone: "error",
  },
  { icon: "refresh-cw", minor: true, time: "1d ago", title: "Billing period updated" },
  { icon: "user", minor: true, time: "1d ago", title: "Customer updated" },
  { icon: "database-01", minor: true, time: "2d ago", title: "Meter reset" },
  { detail: "$29.00", icon: "wallet-01", time: "May 2", title: "Order paid" },
  { detail: "5 → 8 seats", icon: "user", time: "Apr 18", title: "Seats updated" },
  { detail: "$29.00 per month", icon: "sparkles", time: "Apr 2", title: "Subscription created" },
] as const;

type Event = (typeof events)[number];

const EventRow = ({ event }: { event: Event }) => (
  <ActivityFeedItem tone={"tone" in event ? event.tone : "neutral"}>
    <ActivityFeedIndicator>
      <Icon name={event.icon} />
    </ActivityFeedIndicator>
    <ActivityFeedContent>
      <ActivityFeedHeader>
        <ActivityFeedTitle>
          <ActivityFeedLink href="#event">{event.title}</ActivityFeedLink>
        </ActivityFeedTitle>
        <ActivityFeedTime>{event.time}</ActivityFeedTime>
      </ActivityFeedHeader>
      {"detail" in event ? <ActivityFeedDescription>{event.detail}</ActivityFeedDescription> : null}
    </ActivityFeedContent>
  </ActivityFeedItem>
);

export default function ActivityFeedOverviewExample() {
  const segments = foldTimelineItems<Event>(events, (event) => "minor" in event);

  return (
    <ActivityFeed aria-label="Customer events" className="max-w-md">
      {segments.map((segment) =>
        segment.type === "item" ? (
          <EventRow key={segment.item.title} event={segment.item} />
        ) : (
          <ActivityFeedFold key={segment.items[0]?.title}>
            <ActivityFeedFoldTrigger>
              <span className="group-data-panel-open/disclosure:hidden">
                {segment.items.length} collapsed events
              </span>
              <span className="hidden group-data-panel-open/disclosure:inline">
                Hide collapsed events
              </span>
            </ActivityFeedFoldTrigger>
            <ActivityFeedFoldContent>
              {segment.items.map((event) => (
                <EventRow key={event.title} event={event} />
              ))}
            </ActivityFeedFoldContent>
          </ActivityFeedFold>
        ),
      )}
    </ActivityFeed>
  );
}
