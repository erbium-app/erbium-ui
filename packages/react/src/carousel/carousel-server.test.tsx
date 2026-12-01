// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Carousel } from "./index";

describe("Carousel on the server", () => {
  it("renders the same first markup the client hydrates", () => {
    const html = renderToString(
      <Carousel.Root aria-label="Photos" defaultValue={1}>
        <Carousel.Viewport>
          <Carousel.Track>
            <Carousel.Slide>One</Carousel.Slide>
            <Carousel.Slide>Two</Carousel.Slide>
          </Carousel.Track>
        </Carousel.Viewport>
        <Carousel.Previous>Previous</Carousel.Previous>
        <Carousel.Next>Next</Carousel.Next>
        <Carousel.Autoplay>Autoplay</Carousel.Autoplay>
      </Carousel.Root>
    );

    expect({
      autoplayPaused: !html.includes("data-playing"),
      carousel: html.includes('aria-roledescription="carousel"'),
      // No engine yet, so the steps wait for the client.
      nextDisabled: /<button[^>]*disabled[^>]*>Next/u.test(html),
      previousDisabled: /<button[^>]*disabled[^>]*>Previous/u.test(html),
      status: html.includes("<output"),
    }).toStrictEqual({
      autoplayPaused: true,
      carousel: true,
      nextDisabled: true,
      previousDisabled: true,
      status: true,
    });
  });
});
