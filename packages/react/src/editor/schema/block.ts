import { StarterKit } from "@tiptap/starter-kit";

// Keep the initial schema small so saved content has an explicit supported shape.
const blockSchema = StarterKit.configure({
  blockquote: false,
  bulletList: false,
  code: false,
  codeBlock: false,
  dropcursor: false,
  gapcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  horizontalRule: false,
  italic: false,
  link: false,
  listItem: false,
  listKeymap: false,
  orderedList: false,
  strike: false,
  trailingNode: false,
  underline: false,
  undoRedo: false,
});

export { blockSchema };
