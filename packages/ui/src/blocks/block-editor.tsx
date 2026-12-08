import { Editor } from "@erbium-ui/react/editor";
import type {
  EditorBlockAction,
  EditorCommandProps,
  EditorRootProps,
  EditorSlashItem,
} from "@erbium-ui/react/editor";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";
import type { ReactNode } from "react";

import { buttonVariants } from "../classes/button";
import { inputClassName } from "../classes/input";
import { menuItemClassName } from "../classes/menu";
import { Button } from "../components/button";
import { Checkbox } from "../components/checkbox";
import { Icon } from "../components/icon";
import { Menu, MenuContent, MenuTrigger } from "../components/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip";
import { cn } from "../lib/utils";

const extensions = createBlockEditorExtensions({ taskCheckbox: Checkbox });

// A dropped node can have a logical selection with no painted highlight.
const hiddenSelectionClassName =
  "[&_.ProseMirror-hideselection_*::selection]:bg-transparent [&_.ProseMirror-hideselection_*::selection]:text-foreground";

const slashItems = [
  { action: "paragraph", label: "Text", keywords: ["paragraph"] },
  { action: "heading1", label: "Heading 1", keywords: ["h1", "title"] },
  { action: "heading2", label: "Heading 2", keywords: ["h2"] },
  { action: "heading3", label: "Heading 3", keywords: ["h3"] },
  {
    action: "bulletList",
    label: "Bulleted list",
    keywords: ["bullet list", "unordered", "ul"],
  },
  {
    action: "orderedList",
    label: "Numbered list",
    keywords: ["ordered list", "ol"],
  },
  {
    action: "taskList",
    label: "To-do list",
    keywords: ["checklist", "task list", "checkbox", "todo"],
  },
  {
    action: "blockquote",
    label: "Quote",
    keywords: ["blockquote", "citation"],
  },
  {
    action: "codeBlock",
    label: "Code block",
    keywords: ["snippet", "preformatted"],
  },
  {
    action: "horizontalRule",
    label: "Divider",
    keywords: ["horizontal rule", "separator", "hr"],
  },
] satisfies EditorSlashItem[];

const formattingCommands = [
  { action: "toggleBold", label: "Bold", glyph: <Icon name="bold" /> },
  { action: "toggleItalic", label: "Italic", glyph: <Icon name="italic" /> },
  {
    action: "toggleUnderline",
    label: "Underline",
    glyph: <Icon name="underline" />,
  },
  {
    action: "toggleStrike",
    label: "Strikethrough",
    glyph: (
      <span aria-hidden="true" className="line-through">
        S
      </span>
    ),
  },
  { action: "toggleCode", label: "Inline code", glyph: <Icon name="code" /> },
  {
    action: "toggleHighlight",
    label: "Highlight",
    glyph: (
      <span
        aria-hidden="true"
        className="rounded-xs bg-warning-soft px-1 text-warning-soft-foreground"
      >
        A
      </span>
    ),
  },
] satisfies {
  action: EditorCommandProps["action"];
  label: string;
  glyph: ReactNode;
}[];

const LinkControl = () => (
  <Editor.Link>
    <Tooltip>
      <TooltipTrigger
        render={
          <Editor.LinkTrigger
            aria-label="Link"
            className={cn(
              buttonVariants({ size: "icon-sm", variant: "ghost" }),
              "data-active:bg-accent data-active:text-accent-foreground"
            )}
          >
            <Icon name="link-01" />
          </Editor.LinkTrigger>
        }
      />
      <TooltipContent>Link</TooltipContent>
    </Tooltip>
    <Editor.LinkPopup
      className="flex w-80 max-w-(--available-width) origin-(--transform-origin) rounded-lg surface-overlay p-1 text-popover-foreground outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
      data-slot="editor-link-popup"
      positionerClassName="isolate z-50"
    >
      <Editor.LinkForm className="flex w-full items-center gap-tight">
        <Editor.LinkInput
          aria-label="Link URL"
          className={cn(inputClassName, "flex-1")}
          placeholder="Paste or type a link"
        />
        <Button size="sm" type="submit">
          Apply
        </Button>
        <Editor.LinkRemove
          aria-label="Remove link"
          className={buttonVariants({ size: "icon-sm", variant: "ghost" })}
        >
          <Icon name="trash" />
        </Editor.LinkRemove>
      </Editor.LinkForm>
    </Editor.LinkPopup>
  </Editor.Link>
);

const blockActions = [
  { action: "duplicate", label: "Duplicate" },
  { action: "moveUp", label: "Move up" },
  { action: "moveDown", label: "Move down" },
  { action: "delete", label: "Delete" },
] satisfies { action: EditorBlockAction; label: string }[];

const BlockActionItems = () =>
  blockActions.map(({ action, label }) => (
    <Editor.BlockAction
      action={action}
      className={menuItemClassName}
      data-slot="menu-item"
      key={action}
    >
      {label}
    </Editor.BlockAction>
  ));

const BlockActionsMenu = () => (
  <Menu>
    <MenuTrigger render={<Button size="sm" variant="ghost" />}>
      Block actions
    </MenuTrigger>
    <MenuContent align="end">
      <BlockActionItems />
    </MenuContent>
  </Menu>
);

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
      <div className="flex justify-end border-b border-border p-1">
        <BlockActionsMenu />
      </div>
    )}
    {!readOnly && (
      <Editor.SelectionToolbar
        aria-label="Text formatting"
        className="relative z-50 flex w-fit items-center gap-tight rounded-lg surface-overlay p-0.5 text-foreground"
        data-slot="editor-toolbar"
      >
        {formattingCommands.map(({ action, label, glyph }) => (
          <Tooltip key={action}>
            <TooltipTrigger
              render={
                <Editor.Command
                  action={action}
                  aria-label={label}
                  className={cn(
                    buttonVariants({ size: "icon-sm", variant: "ghost" }),
                    "data-active:bg-accent data-active:text-accent-foreground"
                  )}
                >
                  {glyph}
                </Editor.Command>
              }
            />
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ))}
        <LinkControl />
      </Editor.SelectionToolbar>
    )}
    {!readOnly && (
      <Editor.BlockDragMenu
        trigger={{
          "aria-label": "Block actions for hovered block",
          className:
            "flex size-7 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground active:cursor-grabbing",
          tabIndex: -1,
          children: (
            <span aria-hidden="true" className="grid grid-cols-2 gap-joined">
              {[1, 2, 3, 4, 5, 6].map((dot) => (
                <span className="size-0.5 rounded-full bg-current" key={dot} />
              ))}
            </span>
          ),
        }}
      >
        <MenuContent align="start" side="inline-start">
          <BlockActionItems />
        </MenuContent>
      </Editor.BlockDragMenu>
    )}
    <Editor.Content
      className={cn(
        "relative text-foreground [&_.editor-dropcursor]:bg-ring [&_.tiptap]:min-h-32 [&_.tiptap]:py-4 [&_.tiptap]:ps-12 [&_.tiptap]:pe-4 [&_.tiptap]:outline-none [&_.tiptap:focus-visible]:ring-2 [&_.tiptap:focus-visible]:ring-ring [&_h1]:text-display [&_h2]:text-title [&_h3]:text-subtitle [&_p+p]:mt-2",
        "[&_.tiptap_:is(ul,ol)]:ps-6 [&_.tiptap_blockquote]:border-s-2 [&_.tiptap_blockquote]:border-border [&_.tiptap_blockquote]:ps-4 [&_.tiptap_hr]:my-4 [&_.tiptap_hr]:border-border [&_.tiptap_ol]:list-decimal [&_.tiptap_pre]:overflow-x-auto [&_.tiptap_pre]:rounded-md [&_.tiptap_pre]:bg-muted [&_.tiptap_pre]:p-3 [&_.tiptap_ul]:list-disc",
        "[&_.tiptap_:not(pre)>code]:rounded-sm [&_.tiptap_:not(pre)>code]:bg-muted [&_.tiptap_:not(pre)>code]:px-1",
        "[&_.tiptap_a]:text-link [&_.tiptap_a]:underline [&_.tiptap_a]:underline-offset-4",
        "[&_.tiptap_mark]:rounded-xs [&_.tiptap_mark]:bg-warning-soft [&_.tiptap_mark]:text-warning-soft-foreground",
        // The checkbox sits on the first line of its task, however the text wraps.
        "**:data-[slot=task-item]:flex **:data-[slot=task-item]:items-start **:data-[slot=task-item]:gap-related **:data-[slot=task-item-checkbox]:flex **:data-[slot=task-item-checkbox]:h-lh **:data-[slot=task-item-checkbox]:items-center **:data-[slot=task-item-content]:min-w-0 **:data-[slot=task-item-content]:flex-1 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:ps-0",
        hiddenSelectionClassName
      )}
      data-slot="editor-content"
    />
    {!readOnly && (
      <Editor.SlashMenu
        aria-label="Insert block"
        className="relative z-50 max-h-60 min-w-44 overflow-y-auto overscroll-contain rounded-lg surface-overlay p-1 text-foreground"
        data-slot="editor-slash-menu"
        itemClassName="block w-full cursor-pointer rounded-md px-2 py-1 text-start text-control data-active:bg-accent hover:bg-accent"
        items={slashItems}
      />
    )}
  </Editor.Root>
);

export { BlockEditor };

export type { BlockEditorProps };
