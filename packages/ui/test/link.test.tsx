import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Button } from "../src/components/button";
import { TargetLink } from "../src/components/link";
import { isExternalUrl } from "../src/lib/external-link";
import { createResponseElementHooks } from "../src/lib/streaming-response-markup";

const site = "https://base-ui.com";

describe(TargetLink, () => {
  it("opens another site in a new tab and says so", () => {
    render(<TargetLink href={site}>Base UI</TargetLink>);

    const link = screen.getByRole("link", { name: "Base UI" });

    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.getAttribute("aria-description")).toBe("Opens in a new tab");
  });

  it.each(["/docs", "#usage", "mailto:hi@example.com", "tel:123"])(
    "keeps %s in the same tab",
    (href) => {
      render(<TargetLink href={href}>Go</TargetLink>);

      const link = screen.getByRole("link", { name: "Go" });

      expect(link.hasAttribute("target")).toBeFalsy();
      expect(link.hasAttribute("rel")).toBeFalsy();
      expect(link.hasAttribute("aria-description")).toBeFalsy();
    }
  );

  it("lets the caller keep another site in the same tab", () => {
    render(
      <TargetLink href={site} target="_self">
        Base UI
      </TargetLink>
    );

    const link = screen.getByRole("link", { name: "Base UI" });

    expect(link.getAttribute("target")).toBe("_self");
    expect(link.hasAttribute("rel")).toBeFalsy();
    expect(link.hasAttribute("aria-description")).toBeFalsy();
  });

  it("applies to the components that render a link", () => {
    render(<Button href={site}>Base UI</Button>);

    expect(
      screen.getByRole("link", { name: "Base UI" }).getAttribute("target")
    ).toBe("_blank");
  });
});

describe(isExternalUrl, () => {
  it("finds URLs that name their own host", () => {
    expect(isExternalUrl("HTTPS://example.com")).toBeTruthy();
    expect(isExternalUrl("//example.com")).toBeTruthy();
    expect(isExternalUrl("/to?next=https://example.com")).toBeFalsy();
  });
});

describe(createResponseElementHooks, () => {
  const { a } = createResponseElementHooks("/icons.svg");

  it("treats links in a response as Link does", () => {
    expect(a?.(`<a data-markdown="a" href="${site}">Base UI</a>`)).toBe(
      `<a aria-description="Opens in a new tab" rel="noopener noreferrer" target="_blank" data-markdown="a" href="${site}">Base UI</a>`
    );
    expect(a?.('<a href="/docs">Docs</a>')).toBe('<a href="/docs">Docs</a>');
  });
});
