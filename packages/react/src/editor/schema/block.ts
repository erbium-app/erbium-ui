import { StarterKit } from "@tiptap/starter-kit";

const blockSchema = StarterKit.configure({
  code: false,
  dropcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  italic: false,
  link: false,
  strike: false,
  trailingNode: false,
  underline: false,
  undoRedo: false,
});

export { blockSchema };
