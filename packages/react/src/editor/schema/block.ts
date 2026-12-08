import { Highlight } from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { StarterKit } from "@tiptap/starter-kit";

const blockSchema = StarterKit.configure({
  dropcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  link: false,
  trailingNode: false,
  undoRedo: false,
});

const blockExtensions = [
  TaskList,
  TaskItem.configure({ nested: true }),
  Highlight,
];

export { blockExtensions, blockSchema };
