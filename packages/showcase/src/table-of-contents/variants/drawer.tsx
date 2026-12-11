import { Button } from "@erbium/ui/components/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
  DrawerTrigger,
} from "@erbium/ui/components/drawer";
import { Icon } from "@erbium/ui/components/icon";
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

const ContentsDrawer = () => {
  const { onNavigate, popupProps, rootProps } = useTableOfContentsOverlay();

  return (
    <Drawer {...rootProps} showSwipeHandle>
      <DrawerTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className="min-h-control-touch touch-manipulation"
          />
        }
      >
        <Icon name="list" />
        On this page
      </DrawerTrigger>
      <DrawerPanel {...popupProps} showCloseButton className="max-h-[70dvh]">
        <DrawerHeader>
          <DrawerTitle>On this page</DrawerTitle>
        </DrawerHeader>
        <DrawerContent>
          <TableOfContents aria-label="On this page">
            <TableOfContentsList>
              {(entry) => (
                <TableOfContentsItem key={entry.id} entry={entry}>
                  <TableOfContentsLink onNavigate={onNavigate} />
                </TableOfContentsItem>
              )}
            </TableOfContentsList>
          </TableOfContents>
        </DrawerContent>
      </DrawerPanel>
    </Drawer>
  );
};

export default function TableOfContentsDrawerExample() {
  const article = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(article, { history: "none" });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-group p-4">
      <TableOfContentsRoot source={source}>
        <ContentsDrawer />
      </TableOfContentsRoot>
      <div className="flex w-full">
        <Article ref={article} />
      </div>
    </div>
  );
}
