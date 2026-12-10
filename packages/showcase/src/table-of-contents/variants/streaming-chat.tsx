import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
import { Message, MessageContent } from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
  useHeadingsSource,
  useTableOfContents,
} from "@erbium/ui/components/table-of-contents";
import { useRef } from "react";

import { useSimulatedReply } from "../../streaming";

const reply = `## Start with the faintest light

Choose a spot with a clear horizon and give your eyes a few minutes to adjust. A fixed landmark makes it easier to tell which lights are moving and which belong to the sky.

## Find north

Look for the Big Dipper. Follow the line through the two stars at the outer edge of its bowl toward Polaris. If the Dipper is hidden, look for Cassiopeia on the other side of the pole.

### Check your bearings

Hold a compass away from your phone or other metal objects. Compare its reading with Polaris so you have a reference even if clouds move in.

## Keep a short observing log

Write down the time, sky conditions, and two or three things you noticed. A tiny sketch of the horizon will help you find the same view the next time you go out.

## Plan the next session

Come back at the same hour on a clear night. Start with the objects you recognized and add one unfamiliar constellation before you pack up.
`;

const ReplyContents = () => {
  const { entries } = useTableOfContents();

  return (
    entries.length > 0 && (
      <TableOfContents>
        <TableOfContentsTitle>In this reply</TableOfContentsTitle>
        <TableOfContentsList>
          {(entry) => (
            <TableOfContentsItem key={entry.id} entry={entry}>
              <TableOfContentsLink />
            </TableOfContentsItem>
          )}
        </TableOfContentsList>
      </TableOfContents>
    )
  );
};

export default function TableOfContentsStreamingChatExample() {
  const viewport = useRef<HTMLDivElement>(null);
  const response = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(response, { history: "none" });
  const { start, status, stop, text } = useSimulatedReply();
  const busy = status === "submitted" || status === "streaming";

  const streamReply = () => {
    viewport.current?.scrollTo({ behavior: "instant", top: 0 });

    void start(reply);
  };

  return (
    <TableOfContentsRoot source={source}>
      <div className="mx-auto grid w-full max-w-4xl min-w-0 grid-cols-[minmax(0,1fr)_10rem] items-start gap-related p-panel">
        <div className="col-span-full flex min-h-11 items-center">
          <Button
            size="sm"
            variant="outline"
            onClick={busy ? stop : streamReply}
          >
            {busy ? "Stop" : "Stream reply"}
          </Button>
        </div>
        <MessageScrollerProvider
          autoScroll={false}
          defaultScrollPosition="start"
        >
          <MessageScroller className="h-80 min-w-0 rounded-lg border">
            <MessageScrollerViewport
              ref={viewport}
              aria-label="Chat transcript"
            >
              <MessageScrollerContent
                aria-busy={busy}
                className="gap-group p-panel"
              >
                <MessageScrollerItem>
                  <Message align="end">
                    <MessageContent>
                      <Bubble variant="muted">
                        <BubbleContent>
                          How should I plan my first night of stargazing?
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
                <MessageScrollerItem>
                  <Message>
                    <MessageContent>
                      <StreamingResponse
                        ref={response}
                        status={status}
                        text={text}
                      />
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>
        <ReplyContents />
      </div>
    </TableOfContentsRoot>
  );
}
