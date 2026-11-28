import {
  ActivityFeed,
  ActivityFeedContent,
  ActivityFeedDescription,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedTime,
  ActivityFeedTitle,
} from "@erbium/ui/components/activity-feed";

const steps = [
  {
    detail: "$29.00 for the Pro plan",
    status: "complete",
    time: "Apr 2",
    title: "Purchase made",
    tone: "neutral",
  },
  {
    detail: "The cardholder does not recognize it",
    status: "complete",
    time: "May 9",
    title: "Payment disputed",
    tone: "neutral",
  },
  {
    detail: "2 days left to respond",
    status: "current",
    time: "May 20",
    title: "Respond with evidence",
    tone: "error",
  },
  {
    detail: "The card network decides",
    status: "upcoming",
    title: "Under review",
    tone: "neutral",
  },
] as const;

export default function ActivityFeedStepsExample() {
  return (
    <ActivityFeed variant="rail" aria-label="Dispute" className="max-w-md">
      {steps.map((step) => (
        <ActivityFeedItem key={step.title} status={step.status} tone={step.tone}>
          <ActivityFeedIndicator variant="dot" />
          <ActivityFeedContent>
            <ActivityFeedTitle>{step.title}</ActivityFeedTitle>
            {"time" in step ? <ActivityFeedTime>{step.time}</ActivityFeedTime> : null}
            <ActivityFeedDescription>{step.detail}</ActivityFeedDescription>
          </ActivityFeedContent>
        </ActivityFeedItem>
      ))}
    </ActivityFeed>
  );
}
