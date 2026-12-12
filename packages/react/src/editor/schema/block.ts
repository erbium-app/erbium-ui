import { Highlight } from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { StarterKit } from "@tiptap/starter-kit";

// The block document's shape. Editing behavior, such as history and the drop cursor, is added by
// the preset, so this list stays usable where no editor view exists.
const blockStarterKit = StarterKit.configure({
  dropcursor: false,
  hardBreak: false,
  heading: { levels: [1, 2, 3] },
  // Clicks place the caret; read-only documents follow links natively.
  link: { openOnClick: false, defaultProtocol: "https" },
  trailingNode: false,
  undoRedo: false,
});

const blockTaskItem = TaskItem.configure({ nested: true });

const createBlockSchema = (
  starterKit = blockStarterKit,
  taskItem = blockTaskItem
) => [starterKit, TaskList, taskItem, Highlight];

export { blockStarterKit, blockTaskItem, createBlockSchema };
