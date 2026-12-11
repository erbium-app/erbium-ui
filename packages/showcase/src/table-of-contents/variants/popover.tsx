import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@erbium/ui/components/popover";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  useHeadingsSource,
  useTableOfContentsOverlay,
} from "@erbium/ui/components/table-of-contents";
import { useRef } from "react";

import { Article } from "#table-of-contents/article.tsx";

const ContentsPopover = () => {
  const { onNavigate, popupProps, rootProps } = useTableOfContentsOverlay();

  return (
    <Popover {...rootProps}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <Icon name="list" />
        On this page
      </PopoverTrigger>
      <PopoverContent {...popupProps} align="start" className="w-56">
        <TableOfContents aria-label="On this page">
          <TableOfContentsList>
            {(entry) => (
              <TableOfContentsItem key={entry.id} entry={entry}>
                <TableOfContentsLink onNavigate={onNavigate} />
              </TableOfContentsItem>
            )}
          </TableOfContentsList>
        </TableOfContents>
      </PopoverContent>
    </Popover>
  );
};

export default function TableOfContentsPopoverExample() {
  const article = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(article, { history: "none" });

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-group p-4">
      <TableOfContentsRoot source={source}>
        <ContentsPopover />
      </TableOfContentsRoot>
      <div className="flex w-full">
        <Article ref={article} />
      </div>
    </div>
  );
}
