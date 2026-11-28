import {
  ActivityFeed,
  ActivityFeedContent,
  ActivityFeedDescription,
  ActivityFeedHeader,
  ActivityFeedIndicator,
  ActivityFeedItem,
  ActivityFeedTime,
  ActivityFeedTitle,
} from "@erbium/ui/components/activity-feed";
import { Icon } from "@erbium/ui/components/icon";
import { Spinner } from "@erbium/ui/components/spinner";

const reads = ["vite.config.ts", "package.json"];

export default function ActivityFeedTraceExample() {
  return (
    <ActivityFeed variant="rail" aria-label="Agent run" className="max-w-md">
      <ActivityFeedItem>
        <ActivityFeedIndicator>
          <Icon name="search-01" />
        </ActivityFeedIndicator>
        <ActivityFeedContent>
          <ActivityFeedHeader>
            <ActivityFeedTitle>Searched files</ActivityFeedTitle>
            <ActivityFeedTime>1.7s</ActivityFeedTime>
          </ActivityFeedHeader>
          <ActivityFeed className="[--activity-mark:--spacing(5)]">
            {reads.map((file) => (
              <ActivityFeedItem key={file} className="px-0 py-1">
                <ActivityFeedIndicator>
                  <Icon name="file-text" />
                </ActivityFeedIndicator>
                <ActivityFeedContent className="pt-0">
                  <ActivityFeedDescription>{file}</ActivityFeedDescription>
                </ActivityFeedContent>
              </ActivityFeedItem>
            ))}
          </ActivityFeed>
        </ActivityFeedContent>
      </ActivityFeedItem>
      <ActivityFeedItem tone="error">
        <ActivityFeedIndicator>
          <Icon name="triangle-alert" />
        </ActivityFeedIndicator>
        <ActivityFeedContent>
          <ActivityFeedHeader>
            <ActivityFeedTitle>Tests failed</ActivityFeedTitle>
            <ActivityFeedTime>1.4s</ActivityFeedTime>
          </ActivityFeedHeader>
          <ActivityFeedDescription>2 of 237 tests failed</ActivityFeedDescription>
        </ActivityFeedContent>
      </ActivityFeedItem>
      <ActivityFeedItem status="current" tone="info">
        <ActivityFeedIndicator>
          <Spinner size="xs" />
        </ActivityFeedIndicator>
        <ActivityFeedContent>
          <ActivityFeedTitle>Fixing</ActivityFeedTitle>
        </ActivityFeedContent>
      </ActivityFeedItem>
    </ActivityFeed>
  );
}
