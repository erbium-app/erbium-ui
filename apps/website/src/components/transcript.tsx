import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import type { ReactNode, Ref } from "react";

/** A prompt, on the reader's side of the transcript. */
export const PromptTurn = ({ children }: { children: string }) => (
  <Message align="end">
    <MessageContent>
      <Bubble variant="muted">
        <BubbleContent className="whitespace-pre-wrap">
          {children}
        </BubbleContent>
      </Bubble>
    </MessageContent>
  </Message>
);

/** The agent's reply, rendered as Markdown as it streams. */
export const ReplyTurn = ({
  text,
  status = "complete",
  error,
}: {
  text: string;
  status?: ResponseStatus;
  error?: ReactNode;
}) => (
  <Message>
    <MessageContent>
      <StreamingResponse text={text} status={status} error={error} />
    </MessageContent>
  </Message>
);

export interface TranscriptItem {
  id: string;
  /** Prompts anchor a new turn near the top of the viewport, with the reply growing below. */
  anchor: boolean;
  content: ReactNode;
  /** The element id an outline jumps to. */
  targetId?: string;
}

interface TranscriptProps {
  items: readonly TranscriptItem[];
  viewportRef?: Ref<HTMLDivElement>;
  /** Overlays positioned over the transcript, such as an outline on its start edge. */
  children?: ReactNode;
}

/**
 * The scrolling conversation. A saved chat opens at its last prompt, a new prompt starts near
 * the top, and a streaming reply never pulls a reader who has scrolled away.
 */
export const Transcript = ({
  items,
  viewportRef,
  children,
}: TranscriptProps) => (
  <MessageScrollerProvider defaultScrollPosition="last-anchor">
    <MessageScroller className="@container flex-1">
      <MessageScrollerViewport ref={viewportRef} aria-label="Chat transcript">
        <MessageScrollerContent className="mx-auto w-full max-w-3xl p-6">
          {items.map((item) => (
            <MessageScrollerItem
              key={item.id}
              id={item.targetId}
              className={
                item.targetId === undefined ? undefined : "scroll-mt-6"
              }
              messageId={item.id}
              scrollAnchor={item.anchor}
            >
              {item.content}
            </MessageScrollerItem>
          ))}
        </MessageScrollerContent>
      </MessageScrollerViewport>
      {children}
      <MessageScrollerButton />
    </MessageScroller>
  </MessageScrollerProvider>
);
