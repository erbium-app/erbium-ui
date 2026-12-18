import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";

interface PlaygroundProps {
  autoScroll: boolean;
  scrollPreviousItemPeek: number;
  messageCount: number;
}

export const defaultProps = {
  autoScroll: true,
  messageCount: 12,
  scrollPreviousItemPeek: 64,
} satisfies PlaygroundProps;

export default function MessageScrollerPlaygroundExample({
  messageCount,
  ...props
}: PlaygroundProps = defaultProps) {
  return (
    <MessageScroller className="h-48 w-80 rounded-lg border" {...props}>
      <MessageScrollerViewport>
        <MessageScrollerContent className="gap-related p-4">
          {Array.from({ length: messageCount }, (_, index) => (
            <MessageScrollerItem
              key={index}
              messageId={`message-${index}`}
              scrollAnchor={index % 2 === 0}
            >
              Message {index + 1}
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      <MessageScrollerButton />
    </MessageScroller>
  );
}
