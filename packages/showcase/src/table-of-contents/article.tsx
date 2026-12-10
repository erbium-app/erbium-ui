import { ScrollArea } from "@erbium/ui/components/scroll-area";
import type { Ref } from "react";

const sections = [
  {
    level: 2,
    text: "Start with the main concepts and see how the parts fit together.",
    title: "Overview",
  },
  {
    level: 2,
    text: "Install the component and add it beside the content it describes.",
    title: "Installation",
  },
  {
    level: 3,
    text: "Any page with headings works. Each heading can keep its own ID.",
    title: "Requirements",
  },
  {
    level: 3,
    text: "Copy the source into your project and change whatever you need.",
    title: "Manual setup",
  },
  {
    level: 2,
    text: "Pick a source for the entries, then arrange the parts around it.",
    title: "Configuration",
  },
  {
    level: 3,
    text: "Read headings from the page, or pass the entries you already have.",
    title: "Sources",
  },
  {
    level: 3,
    text: "Show rows of text, a rail of ticks, or both from one root.",
    title: "Views",
  },
  {
    level: 2,
    text: "Links, landmarks, and the current section are announced for you.",
    title: "Accessibility",
  },
  {
    level: 2,
    text: "Add the same outline to a chat reply or an editor.",
    title: "Next steps",
  },
] as const;

/** An article that scrolls on its own. `ref` is the element that holds its headings. */
export const Article = ({ ref }: { ref: Ref<HTMLDivElement> }) => (
  <ScrollArea
    className="h-80 min-w-0 flex-1 rounded-lg border"
    viewportRender={<div ref={ref} />}
    contentClassName="p-4"
  >
    {sections.map(({ level, text, title }) => {
      const Heading = level === 2 ? "h2" : "h3";

      return (
        <section key={title} className="min-h-40 pb-6">
          <Heading
            className={
              level === 2
                ? "scroll-mt-4 text-title"
                : "scroll-mt-4 text-subtitle"
            }
          >
            {title}
          </Heading>
          <p className="mt-2 text-muted-foreground">{text}</p>
        </section>
      );
    })}
  </ScrollArea>
);
