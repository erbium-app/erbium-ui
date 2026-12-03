import {
  StreamingResponse,
  useTextStream,
} from "@erbium/ui/blocks/streaming-response";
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
  TableOfContentsRoot,
  useTableOfContentsHeadings,
} from "@erbium/ui/components/table-of-contents";
import { useId, useState } from "react";

import { simulateStream } from "../../streaming";
import { CompactContents, InlineContents } from "../contents";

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

export default function TableOfContentsStreamingChatExample() {
  const responseId = useId();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [response, setResponse] = useState<HTMLDivElement | null>(null);
  const { error, start, status, stop, text } = useTextStream();
  const items = useTableOfContentsHeadings(response, responseId);
  const busy = status === "pending" || status === "streaming";

  const streamReply = () => {
    viewport?.scrollTo({ behavior: "instant", top: 0 });

    void start((signal) => simulateStream(reply, { signal }));
  };

  return (
    <TableOfContentsRoot
      contentRoot={response}
      items={items}
      scrollRoot={viewport}
    >
      <div className="mx-auto grid w-full max-w-4xl min-w-0 grid-cols-1 items-start gap-related p-panel lg:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="col-span-full flex min-h-11 flex-wrap items-center gap-related">
          <Button
            size="sm"
            variant="outline"
            onClick={busy ? stop : streamReply}
          >
            {busy ? "Stop" : "Stream reply"}
          </Button>
          <CompactContents title="In this reply" />
        </div>
        <MessageScrollerProvider
          autoScroll={false}
          defaultScrollPosition="start"
        >
          <MessageScroller className="h-80 min-w-0 rounded-lg border">
            <MessageScrollerViewport
              ref={setViewport}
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
                        ref={setResponse}
                        status={status}
                        text={text}
                        error={error?.message}
                      />
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>
        <InlineContents className="hidden lg:block" title="In this reply" />
      </div>
    </TableOfContentsRoot>
  );
}
