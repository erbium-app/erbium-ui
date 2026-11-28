// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { Timeline } from "./index";

describe("timeline on the server", () => {
  it("places every span without measuring anything", () => {
    const markup = renderToString(
      <Timeline.Root start={0} end={10} unit={1} unitSize={5} initialTime={5}>
        <Timeline.Viewport aria-label="Plan">
          <Timeline.Track>
            <Timeline.Span start={2} end={4} />
            <Timeline.Cursor />
          </Timeline.Track>
        </Timeline.Viewport>
      </Timeline.Root>,
    );

    expect([
      markup.includes("--timeline-track-length:50px"),
      markup.includes("inset-inline-start:20%"),
      markup.includes("width:20%"),
    ]).toStrictEqual([true, true, true]);
  });
});
