import { ScrollArea } from "@erbium/ui/components/scroll-area";
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsPreview,
  TableOfContentsRail,
  TableOfContentsTick,
  useTableOfContents,
} from "@erbium/ui/components/table-of-contents";

/** The element id a prompt's transcript row carries, so the outline can jump to it. */
export const promptTarget = (messageId: string) => `prompt-${messageId}`;

/** The prompt's first line, short enough to name a link. */
export const promptTitle = (prompt: string) => {
  const line = prompt.trim().split("\n", 1)[0] ?? "";

  return line.length > 120 ? `${line.slice(0, 119).trimEnd()}…` : line;
};

/**
 * One tick per question on the transcript's start edge. Each tick jumps to its question, and a
 * card beside the pointer names it; the question in view is marked as the reader scrolls. It shows once a
 * chat has a second question and only where the transcript leaves room beside its column.
 */
export const PromptOutline = () => {
  const { entries } = useTableOfContents();

  if (entries.length < 2) {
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
        <TableOfContentsRail className="py-1">
          {(entry) => (
            <TableOfContentsItem key={entry.id} entry={entry}>
              <TableOfContentsLink>
                <TableOfContentsTick />
              </TableOfContentsLink>
            </TableOfContentsItem>
          )}
        </TableOfContentsRail>
      </ScrollArea>
      <TableOfContentsPreview />
    </TableOfContents>
  );
};
