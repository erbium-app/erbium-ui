import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
  useHeadingsSource,
} from "@erbium/ui/components/table-of-contents";
import { useRef } from "react";

import { Article } from "#table-of-contents/article.tsx";

export default function TableOfContentsExample() {
  const article = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(article, { history: "none" });

  return (
    <div className="flex w-full max-w-3xl items-start gap-group p-4">
      <Article ref={article} />
      <TableOfContentsRoot source={source}>
        <TableOfContents className="w-40 shrink-0">
          <TableOfContentsTitle>On this page</TableOfContentsTitle>
          <TableOfContentsList>
            {(entry) => (
              <TableOfContentsItem key={entry.id} entry={entry}>
                <TableOfContentsLink />
              </TableOfContentsItem>
            )}
          </TableOfContentsList>
        </TableOfContents>
      </TableOfContentsRoot>
    </div>
  );
}
