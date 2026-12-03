import { ScrollArea } from "@erbium/ui/components/scroll-area";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsTick,
  useTableOfContents,
} from "@erbium/ui/components/table-of-contents";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@erbium/ui/components/tooltip";

/** The element id a prompt's transcript row carries, so the outline can jump to it. */
export const promptTarget = (messageId: string) => `prompt-${messageId}`;

/** The prompt's first line, short enough to name a link. */
export const promptTitle = (prompt: string) => {
  const line = prompt.trim().split("\n", 1)[0] ?? "";

  return line.length > 120 ? `${line.slice(0, 119).trimEnd()}…` : line;
};

/**
 * One tick per question on the transcript's start edge. Each tick jumps to its question and
 * names it in a tooltip; the question in view is marked as the reader scrolls. It shows once a
 * chat has a second question and only where the transcript leaves room beside its column.
 */
export const PromptOutline = () => {
  const { items } = useTableOfContents();

  if (items.length < 2) {
    return null;
  }

  return (
    <TableOfContents
      aria-label="Questions in this chat"
      className="pointer-events-none absolute inset-y-0 inset-s-2 hidden items-center @4xl:flex"
    >
      <ScrollArea
        className="pointer-events-auto"
        viewportClassName="max-h-[60svh] overscroll-contain"
        scrollbar="none"
      >
        <TooltipProvider>
          <TableOfContentsList className="gap-0 py-1">
            {items.map(({ id, title }) => (
              <TableOfContentsItem key={id}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <TableOfContentsLink
                        targetId={id}
                        className="group/tick flex h-4 w-10 items-center px-2 py-0"
                      />
                    }
                  >
                    <TableOfContentsTick className="origin-left scale-x-50 opacity-60 transition duration-150 ease-out group-hover/tick:opacity-100 group-data-active/tick:scale-x-100 group-data-active/tick:opacity-100 motion-reduce:transition-none rtl:origin-right" />
                    <span className="sr-only">{title}</span>
                  </TooltipTrigger>
                  <TooltipContent side="inline-end" sideOffset={8}>
                    <span className="line-clamp-3">{title}</span>
                  </TooltipContent>
                </Tooltip>
              </TableOfContentsItem>
            ))}
          </TableOfContentsList>
        </TooltipProvider>
      </ScrollArea>
    </TableOfContents>
  );
};
