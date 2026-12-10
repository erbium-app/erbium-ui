import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "../src/components/steps";
import type { StepsStatus } from "../src/components/steps";

const Step = ({
  children,
  status,
  title,
}: {
  children?: React.ReactNode;
  status?: StepsStatus;
  title: string;
}) => (
  <StepsItem status={status}>
    <StepsMarker />
    <StepsContent>
      <StepsTitle
        // oxlint-disable-next-line jsx-a11y/heading-has-content -- StepsTitle renders the heading with its children.
        render={<h3 />}
      >
        {title}
      </StepsTitle>
      {children}
    </StepsContent>
  </StepsItem>
);

const slot = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`:scope > [data-slot=${name}]`);

describe(Steps, () => {
  it("leaves the marker empty for its number, with no progress, when a step has no status", () => {
    render(
      <Steps>
        <Step title="Install" />
      </Steps>
    );

    const item = screen.getByRole("listitem");

    expect(slot(item, "steps-marker")?.childNodes).toHaveLength(0);
    expect(item.hasAttribute("aria-current")).toBeFalsy();
    expect(slot(item, "steps-line")?.dataset.filled).toBeUndefined();
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe(
      "Install"
    );
  });

  it("says which step is done and which is current", () => {
    render(
      <Steps>
        <Step status="complete" title="Ordered" />
        <Step status="current" title="Shipped" />
        <Step status="upcoming" title="Delivered" />
      </Steps>
    );

    const items = screen.getAllByRole("listitem");

    expect(
      items.map((item) => ({
        current: item.getAttribute("aria-current"),
        done: within(item).queryByText("Completed") !== null,
        filled: slot(item, "steps-line")?.dataset.filled === "",
      }))
    ).toStrictEqual([
      { current: null, done: true, filled: true },
      { current: "step", done: false, filled: false },
      { current: null, done: false, filled: false },
    ]);
  });

  it("marks a line as drawing only while it moves", () => {
    const { rerender } = render(
      <Steps>
        <Step status="current" title="Ordered" />
        <Step status="upcoming" title="Shipped" />
      </Steps>
    );

    const line = document.querySelector<HTMLElement>("[data-slot=steps-line]");
    const fill = line && slot(line, "steps-line-fill");

    if (!line || !fill) {
      throw new Error("The first step has no line.");
    }

    expect(line.dataset.drawing).toBeUndefined();

    rerender(
      <Steps>
        <Step status="complete" title="Ordered" />
        <Step status="current" title="Shipped" />
      </Steps>
    );

    expect(line.dataset.drawing).toBe("");

    fireEvent.transitionEnd(fill);

    expect(line.dataset.drawing).toBeUndefined();
  });

  it("keeps the status of an outer step out of the steps nested in it", () => {
    render(
      <Steps>
        <Step status="complete" title="Outer">
          <Steps aria-label="Inner">
            <Step title="Nested" />
          </Steps>
        </Step>
      </Steps>
    );

    const nested = within(
      screen.getByRole("list", { name: "Inner" })
    ).getByRole("listitem");

    expect(slot(nested, "steps-marker")?.dataset.status).toBeUndefined();
    expect(slot(nested, "steps-line")?.dataset.filled).toBeUndefined();
  });
});
