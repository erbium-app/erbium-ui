import type { SessionItem } from "@erbium-ui/react/session";
import { Trace, TraceItem } from "@erbium/ui/blocks/trace";
import { Message, MessageContent } from "@erbium/ui/components/message";

const rows: readonly SessionItem[] = [
  {
    attemptId: "build",
    itemId: "summary",
    kind: "ReasoningSummary",
    status: "completed",
    item: {
      _tag: "ReasoningSummary",
      id: "summary",
      text: "Check the lockfile before rebuilding.",
    },
  },
  {
    attemptId: "build",
    itemId: "install",
    kind: "Tool",
    status: "failed",
    item: {
      _tag: "Tool",
      id: "install",
      name: "Install dependencies",
      status: "failed",
      text: "Outdated lockfile",
    },
  },
  {
    attemptId: "build",
    itemId: "update",
    kind: "Tool",
    status: "streaming",
    preview: {
      _tag: "Preview",
      itemId: "update",
      revision: 2,
      text: "Updating the lockfile",
    },
  },
];

export default function TraceOverviewExample() {
  return (
    <Message>
      <MessageContent>
        <Trace>
          {rows.map((row) => (
            <TraceItem key={row.itemId} row={row} />
          ))}
        </Trace>
      </MessageContent>
    </Message>
  );
}
