// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { MessageScroller } from "./index";

describe("server rendering", () => {
  it("renders the transcript pending placement, without a DOM", () => {
    const html = renderToString(
      <MessageScroller.Root autoScroll defaultScrollPosition="last-anchor">
        <MessageScroller.Viewport>
          <MessageScroller.Content>
            <MessageScroller.Item messageId="prompt" scrollAnchor>
              Hello
            </MessageScroller.Item>
          </MessageScroller.Content>
        </MessageScroller.Viewport>
        <MessageScroller.Button>End</MessageScroller.Button>
      </MessageScroller.Root>
    );

    expect(html).toContain('data-pending-scroll=""');
    expect(html).toContain('role="log"');
    expect(html).toContain('data-message-id="prompt"');
    expect(html).toContain('data-active="false"');
    expect(html).toContain("data-message-scroller-spacer");
  });

  it("renders a transcript that opens at the start as placed", () => {
    const html = renderToString(
      <MessageScroller.Root defaultScrollPosition="start">
        <MessageScroller.Viewport />
      </MessageScroller.Root>
    );

    expect(html).not.toContain("data-pending-scroll");
  });
});
