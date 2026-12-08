import { StarterKit } from "@tiptap/starter-kit";

const blockSchema = StarterKit.configure({
  dropcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  link: false,
  trailingNode: false,
  undoRedo: false,
});

export { blockSchema };
