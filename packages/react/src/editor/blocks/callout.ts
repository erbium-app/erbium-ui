import { mergeAttributes, Node } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

const calloutTones = ["note", "info", "success", "warning", "error"] as const;

type CalloutTone = (typeof calloutTones)[number];

const readCalloutTone = (value?: string): CalloutTone =>
  calloutTones.find((tone) => tone === value) ?? "note";

// The alerts GitHub draws, by the closest meaning.
const alerts: Record<CalloutTone, string> = {
  note: "NOTE",
  info: "IMPORTANT",
  success: "TIP",
  warning: "WARNING",
  error: "CAUTION",
};

/** Blocks set apart from the text around them, in one of the tones. */
const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes: () => ({
    tone: {
      default: "note",
      parseHTML: (element) => readCalloutTone(element.dataset.tone),
      renderHTML: ({ tone }) => ({
        "data-tone": readCalloutTone(String(tone)),
      }),
    },
  }),
  parseHTML: () => [{ tag: 'div[data-type="callout"]' }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-type": "callout", role: "note" }),
    0,
  ],
  renderMarkdown: (node, helpers) => {
    const content = helpers.renderChildren(node.content ?? [], "\n\n");
    const alert = alerts[readCalloutTone(String(node.attrs?.tone))];

    return [`[!${alert}]`, ...content.split("\n")]
      .map((line) => `> ${line}`.trimEnd())
      .join("\n");
  },
  addKeyboardShortcuts() {
    return {
      // At the very start, unwraps the callout and keeps what it holds.
      Backspace: () =>
        this.editor.commands.command(({ tr, dispatch }) => {
          const { $from, empty } = tr.selection;
          const depth = $from.depth - 1;

          if (!empty || depth < 1 || $from.node(depth).type !== this.type) {
            return false;
          }

          if ($from.parentOffset !== 0 || $from.index(depth) !== 0) {
            return false;
          }

          if (dispatch) {
            const start = $from.before(depth);
            const { content } = $from.node(depth);
            tr.replaceWith(start, $from.after(depth), content);
            tr.setSelection(TextSelection.create(tr.doc, start + 1));
          }

          return true;
        }),
    };
  },
});

export { Callout, calloutTones, readCalloutTone };

export type { CalloutTone };
