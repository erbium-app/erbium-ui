import { Highlight } from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { StarterKit } from "@tiptap/starter-kit";

const blockSchema = StarterKit.configure({
  dropcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  // Clicks place the caret; read-only documents follow links natively.
  link: { openOnClick: false, defaultProtocol: "https" },
  trailingNode: false,
  undoRedo: false,
});

const taskItemSchema = TaskItem.configure({ nested: true });

const blockExtensions = [TaskList, taskItemSchema, Highlight];

export { blockExtensions, blockSchema, taskItemSchema };
