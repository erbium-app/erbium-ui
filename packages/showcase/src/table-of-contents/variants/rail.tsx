import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsPreview,
  TableOfContentsRail,
  TableOfContentsRoot,
  TableOfContentsTick,
  useHeadingsSource,
} from "@erbium/ui/components/table-of-contents";
import { useRef } from "react";

import { Article } from "#table-of-contents/article.tsx";

export default function TableOfContentsRailExample() {
  const article = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(article, { history: "none" });

  return (
    <div className="flex w-full max-w-3xl items-center gap-group p-4">
      <TableOfContentsRoot source={source}>
        <TableOfContents aria-label="On this page">
          <TableOfContentsRail>
            {(entry) => (
              <TableOfContentsItem key={entry.id} entry={entry}>
                <TableOfContentsLink>
                  <TableOfContentsTick />
                </TableOfContentsLink>
              </TableOfContentsItem>
            )}
          </TableOfContentsRail>
          <TableOfContentsPreview />
        </TableOfContents>
      </TableOfContentsRoot>
      <Article ref={article} />
    </div>
  );
}
