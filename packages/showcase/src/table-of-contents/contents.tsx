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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@erbium/ui/components/popover";
import { ScrollArea } from "@erbium/ui/components/scroll-area";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRail,
  TableOfContentsTitle,
  useTableOfContents,
} from "@erbium/ui/components/table-of-contents";
import { useIsMobile } from "@erbium/ui/hooks/use-is-mobile";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

interface ContentsLinksProps {
  deferNavigation?: ComponentProps<
    typeof TableOfContentsLink
  >["deferNavigation"];
}

const ContentsLinks = ({ deferNavigation }: ContentsLinksProps) => {
  const { items } = useTableOfContents();
  let baseDepth = 6;

  for (const { depth } of items) {
    baseDepth = Math.min(baseDepth, depth ?? 1);
  }

  return (
    <TableOfContentsList>
      {items.map(({ id, title, depth }) => (
        <TableOfContentsItem
          key={id}
          depth={depth}
          indent={depth === undefined ? 0 : depth - baseDepth}
        >
          <TableOfContentsLink targetId={id} deferNavigation={deferNavigation}>
            {title}
          </TableOfContentsLink>
        </TableOfContentsItem>
      ))}
    </TableOfContentsList>
  );
};

interface InlineContentsProps extends ContentsLinksProps {
  className?: string;
  title: string;
}

export const InlineContents = ({
  className,
  deferNavigation,
  title,
}: InlineContentsProps) => {
  const { items } = useTableOfContents();

  return (
    items.length > 0 && (
      <TableOfContents className={className}>
        <TableOfContentsTitle>{title}</TableOfContentsTitle>
        <ContentsLinks deferNavigation={deferNavigation} />
      </TableOfContents>
    )
  );
};

const useContentsDisclosure = () => {
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  const frame = useRef(0);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
    },
    []
  );

  const deferNavigation = (follow: () => void) => {
    pending.current = follow;
    setOpen(false);
  };

  const onOpenChangeComplete = (nextOpen: boolean) => {
    if (!nextOpen && pending.current) {
      // Wait for the drawer to unmount and release its scroll lock.
      frame.current = requestAnimationFrame(() => {
        const follow = pending.current;
        pending.current = null;
        follow?.();
      });
    }
  };

  return {
    deferNavigation,
    disclosureProps: { open, onOpenChangeComplete, onOpenChange: setOpen },
    finalFocus: () => pending.current === null,
  };
};

const ContentsPopover = ({ title }: { title: string }) => {
  const { deferNavigation, disclosureProps, finalFocus } =
    useContentsDisclosure();

  return (
    <Popover {...disclosureProps}>
      <PopoverTrigger
        aria-label={title}
        openOnHover
        closeDelay={180}
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="h-auto min-h-control-touch w-12"
          />
        }
      >
        <TableOfContentsRail className="px-1.5" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="inline-end"
        className="w-52 max-w-(--available-width) overflow-hidden [--panel-padding-compact:--spacing(1)]"
        aria-label={title}
        finalFocus={finalFocus}
      >
        <ScrollArea
          className="min-h-0"
          viewportClassName="max-h-[min(50dvh,var(--available-height))] overscroll-contain"
          scrollbar="thin"
          contentClassName="in-data-has-overflow-y:pe-2"
        >
          <InlineContents
            className="**:data-[slot=table-of-contents-link]:py-1 **:data-[slot=table-of-contents-title]:py-1"
            deferNavigation={deferNavigation}
            title={title}
          />
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};

const ContentsDrawer = ({ title }: { title: string }) => {
  const { deferNavigation, disclosureProps, finalFocus } =
    useContentsDisclosure();

  return (
    <Drawer {...disclosureProps} showSwipeHandle>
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
        {title}
      </DrawerTrigger>
      <DrawerPanel
        showCloseButton
        finalFocus={finalFocus}
        className="max-h-[70dvh]"
      >
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <DrawerContent>
          <TableOfContents aria-label={title}>
            <ContentsLinks deferNavigation={deferNavigation} />
          </TableOfContents>
        </DrawerContent>
      </DrawerPanel>
    </Drawer>
  );
};

export const CompactContents = ({ title }: { title: string }) => {
  const mobile = useIsMobile();
  const { items } = useTableOfContents();

  if (items.length === 0) {
    return null;
  }

  return mobile ? (
    <ContentsDrawer title={title} />
  ) : (
    <ContentsPopover title={title} />
  );
};
