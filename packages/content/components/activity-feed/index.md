---
title: "Activity Feed"
description: "Events in order, for histories, processes and agent runs."
---

## Usage

Import from `@erbium/ui/components/activity-feed`. Each item pairs an indicator with its content.

```tsx
<ActivityFeed aria-label="History">
  <ActivityFeedItem tone="success">
    <ActivityFeedIndicator>
      <Icon name="check" />
    </ActivityFeedIndicator>
    <ActivityFeedContent>
      <ActivityFeedHeader>
        <ActivityFeedTitle>Order paid</ActivityFeedTitle>
        <ActivityFeedTime>2h ago</ActivityFeedTime>
      </ActivityFeedHeader>
      <ActivityFeedDescription>$29.00</ActivityFeedDescription>
    </ActivityFeedContent>
  </ActivityFeedItem>
</ActivityFeed>
```

For rows placed on a time axis, use [Timeline](/docs/components/timeline).

## Relative time

Render the time as a live [relative time](/docs/react/relative-time):

```tsx
<ActivityFeedTime render={<RelativeTime.Root date={event.createdAt} />} />
```

## Parts

- `ActivityFeed`: the list. `variant` is `plain`, a log of rows and the default, or `rail`, which joins the marks.
- `ActivityFeedItem`: one event, with a `status` of `complete`, `current` or `upcoming` and a `tone`.
- `ActivityFeedIndicator`: an `icon` disc or a `dot`. It is hidden from screen readers, so the text carries the meaning. `--activity-mark` sets its size.
- `ActivityFeedContent`, `ActivityFeedHeader`, `ActivityFeedTitle`, `ActivityFeedTime`, `ActivityFeedDescription`: the text.
- `ActivityFeedLink`: a link in the title that covers the row.
- `ActivityFeedFold`, `ActivityFeedFoldTrigger`, `ActivityFeedFoldContent`: a run of events behind one row.
