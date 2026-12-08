import { Editor } from "@erbium-ui/react/editor";
import type { EditorRootProps } from "@erbium-ui/react/editor";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";

import { buttonVariants } from "../classes/button";
import { cn } from "../lib/utils";

const extensions = createBlockEditorExtensions();

type BlockEditorProps = Omit<
  Extract<EditorRootProps, { extensions: unknown }>,
  "children" | "editor" | "extensions"
>;

const BlockEditor = ({
  className,
  readOnly = false,
  ...props
}: BlockEditorProps) => (
  <Editor.Root
    {...props}
    className={cn("rounded-lg border border-border bg-background", className)}
    data-slot="block-editor"
    extensions={extensions}
    readOnly={readOnly}
  >
    {!readOnly && (
      <Editor.SelectionToolbar
        aria-label="Text formatting"
        className="relative z-50 flex w-fit items-center gap-tight rounded-lg surface-overlay p-0.5 text-foreground"
        data-slot="editor-toolbar"
      >
        <Editor.Command
          action="toggleBold"
          className={cn(
            buttonVariants({ size: "sm", variant: "ghost" }),
            "data-active:bg-accent"
          )}
        >
          Bold
        </Editor.Command>
      </Editor.SelectionToolbar>
    )}
    <Editor.Content
      className="text-foreground [&_.tiptap]:min-h-32 [&_.tiptap]:p-4 [&_.tiptap]:outline-none [&_.tiptap:focus-visible]:ring-2 [&_.tiptap:focus-visible]:ring-ring [&_h1]:text-display [&_h2]:text-title [&_h3]:text-subtitle [&_p+p]:mt-2"
      data-slot="editor-content"
    />
  </Editor.Root>
);

export { BlockEditor };

export type { BlockEditorProps };
