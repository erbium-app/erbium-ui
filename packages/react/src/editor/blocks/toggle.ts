import {
  Details,
  DetailsContent,
  DetailsSummary,
} from "@tiptap/extension-details";

/** A title that shows or hides the blocks below it. Whether it is open is part of the document. */
const createToggleBlocks = (label: string) => [
  Details.extend({
    // HTML, which Markdown readers and models know, in place of Tiptap's own `:::details`.
    renderMarkdown: (node, helpers) => {
      const [summary, content] = node.content ?? [];

      return [
        "<details>",
        `<summary>${helpers.renderChildren(summary?.content ?? [])}</summary>`,
        "",
        helpers.renderChildren(content?.content ?? [], "\n\n"),
        "",
        "</details>",
      ].join("\n");
    },
  }).configure({
    persist: true,
    openWithoutDelay: true,
    renderToggleButton: ({ element, isOpen }) => {
      element.setAttribute("aria-label", label);
      element.setAttribute("aria-expanded", String(isOpen));
    },
  }),
  DetailsSummary,
  DetailsContent,
];

export { createToggleBlocks };
