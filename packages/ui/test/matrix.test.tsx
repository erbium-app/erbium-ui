import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { Matrix } from "#components/matrix";
import type {
  MatrixActivity,
  MatrixStatus,
  MatrixSync,
} from "#components/matrix";

const statuses = [
  "submitted",
  "streaming",
  "awaiting-input",
  "input-streaming",
  "input-complete",
  "approval-requested",
  "approval-responded",
  "complete",
  "error",
] satisfies MatrixStatus[];

const activities = [
  "read",
  "search",
  "edit",
  "command",
  "web",
  "subagent",
  "plan",
  "compact",
  "image",
  "connect",
] satisfies MatrixActivity[];

const syncs = [
  "idle",
  "loading",
  "ready",
  "receiving",
  "persisting",
  "queued",
  "offline",
  "retrying",
  "reloading",
  "rolled-back",
  "error",
] satisfies MatrixSync[];

/** The still drawing, one character a dot. */
const stillOf = (status: MatrixStatus, activity?: MatrixActivity) => {
  const { container } = render(<Matrix status={status} activity={activity} />);

  return Array.from(
    container.querySelectorAll<SVGElement>('[data-slot="matrix"] > g'),
    (dot) => (dot.dataset.lit === undefined ? 0 : 1)
  ).join("");
};

describe(Matrix, () => {
  it("is decorative until it has a label", () => {
    const { container, rerender } = render(<Matrix />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
      "true"
    );

    rerender(<Matrix label="Waiting for a reply" />);

    expect(
      screen.getByRole("img", { name: "Waiting for a reply" })
    ).toBeDefined();
  });

  it("gives each stage its own still drawing", () => {
    const drawings = new Set(statuses.map((status) => stillOf(status)));

    // A call that is running and one that was just approved are the same stage.
    expect(drawings.size).toBe(statuses.length - 1);
    expect(stillOf("approval-responded")).toBe(stillOf("input-complete"));
  });

  it("starts every dot inside one cycle", () => {
    for (const status of statuses) {
      const { container } = render(<Matrix status={status} />);

      for (const dot of container.querySelectorAll<SVGElement>(
        '[data-slot="matrix"] > g'
      )) {
        const phase = Number(dot.style.getPropertyValue("--matrix-phase"));

        expect(phase).toBeGreaterThanOrEqual(0);
        expect(phase).toBeLessThan(1);
      }
    }
  });

  it("lets the kind of work pick the motion only while the work runs", () => {
    const stills = new Set(
      activities.map((activity) => stillOf("input-complete", activity))
    );

    expect(stills.size).toBe(activities.length);
    expect(stillOf("error", "edit")).toBe(stillOf("error"));
    expect(stillOf("approval-requested", "command")).toBe(
      stillOf("approval-requested")
    );
  });

  it("gives each sync state its own still drawing, in place of the status", () => {
    const stills = new Set(
      syncs.map((sync) => {
        const { container } = render(<Matrix status="streaming" sync={sync} />);

        const matrix = container.querySelector<SVGElement>(
          '[data-slot="matrix"]'
        );

        expect(matrix?.dataset.sync).toBe(sync);
        expect(matrix?.dataset.status).toBeUndefined();

        return Array.from(
          container.querySelectorAll<SVGElement>('[data-slot="matrix"] > g'),
          (dot) => (dot.dataset.lit === undefined ? 0 : 1)
        ).join("");
      })
    );

    expect(stills.size).toBe(syncs.length);
  });
});
