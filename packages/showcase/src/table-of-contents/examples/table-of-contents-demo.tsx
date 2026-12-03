import { ScrollArea } from "@erbium/ui/components/scroll-area";
import { TableOfContentsRoot } from "@erbium/ui/components/table-of-contents";
import { useId, useState } from "react";

import { CompactContents, InlineContents } from "../contents";

const sections = [
  {
    id: "overview",
    title: "Overview",
    depth: 2,
    text: "Start with the main concepts and see how the parts fit together.",
  },
  {
    id: "installation",
    title: "Installation",
    depth: 2,
    text: "Install the component and add it beside the content it describes.",
  },
  {
    id: "requirements",
    title: "Requirements",
    depth: 3,
    text: "Give each heading a stable ID that matches its outline entry.",
  },
  {
    id: "configuration",
    title: "Configuration",
    depth: 2,
    text: "Choose the heading levels to include and provide the article viewport when it scrolls independently.",
  },
  {
    id: "next-steps",
    title: "Next steps",
    depth: 2,
    text: "Use the same heading data to compose a desktop rail and a mobile outline.",
  },
];

export default function TableOfContentsExample() {
  const prefix = useId();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);

  const items = sections.map((section) => ({
    ...section,
    id: `${prefix}-${section.id}`,
  }));

  return (
    <TableOfContentsRoot
      contentRoot={viewport}
      items={items}
      scrollRoot={viewport}
    >
      <div className="flex w-full max-w-3xl items-start gap-group p-4">
        <CompactContents title="On this page" />
        <ScrollArea
          className="h-72 min-w-0 flex-1 rounded-lg border"
          viewportRender={<div ref={setViewport} />}
          contentClassName="p-4"
        >
          {items.map(({ id, depth, title, text }) => (
            <section key={id} className="min-h-48 pb-6">
              {depth === 2 ? (
                <h2 id={id} className="scroll-mt-4 text-title">
                  {title}
                </h2>
              ) : (
                <h3 id={id} className="scroll-mt-4 text-subtitle">
                  {title}
                </h3>
              )}
              <p className="mt-2 text-muted-foreground">{text}</p>
            </section>
          ))}
        </ScrollArea>
        <InlineContents
          className="hidden w-40 shrink-0 lg:block"
          title="On this page"
        />
      </div>
    </TableOfContentsRoot>
  );
}
