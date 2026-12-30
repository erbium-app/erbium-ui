import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { CodeBlockFileName } from "#blocks/code-block";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRail,
  TableOfContentsRoot,
  TableOfContentsTick,
  useEntriesSource,
} from "#components/table-of-contents";

describe(CodeBlockFileName, () => {
  it("cuts a name in the middle and keeps the whole of it", () => {
    const { container } = render(
      <CodeBlockFileName>quarterly-report-final.tsx</CodeBlockFileName>
    );

    expect(container.firstElementChild?.childElementCount).toBe(2);
    expect(container.textContent).toBe("quarterly-report-final.tsx");
  });
});

const entries = [{ id: "setup", title: "Setup" }];

const Contents = () => (
  <TableOfContentsRoot source={useEntriesSource(entries)}>
    <TableOfContents aria-label="List">
      <TableOfContentsList>
        {(entry) => (
          <TableOfContentsItem key={entry.id} entry={entry}>
            <TableOfContentsLink />
          </TableOfContentsItem>
        )}
      </TableOfContentsList>
    </TableOfContents>
    <TableOfContents aria-label="Rail">
      <TableOfContentsRail>
        {(entry) => (
          <TableOfContentsItem key={entry.id} entry={entry}>
            <TableOfContentsLink>
              <TableOfContentsTick />
            </TableOfContentsLink>
          </TableOfContentsItem>
        )}
      </TableOfContentsRail>
    </TableOfContents>
  </TableOfContentsRoot>
);

describe("table of contents", () => {
  it("fades an entry's title in a list, and leaves a rail's ticks alone", () => {
    render(<Contents />);

    const [row, tick] = screen.getAllByRole("link", { name: "Setup" });

    expect(
      row?.querySelector('[data-slot="truncate"][data-variant="fade"]')
        ?.textContent
    ).toBe("Setup");
    expect(tick?.querySelector('[data-slot="truncate"]')).toBeNull();
  });
});
