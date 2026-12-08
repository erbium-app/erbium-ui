import { editorCommands } from "@erbium-ui/react/editor";
import type {
  EditorCommand,
  EditorRootProps,
  EditorSlashItem,
} from "@erbium-ui/react/editor";
import type { ReactElement, ReactNode } from "react";

import { Button } from "../components/button";
import { Icon } from "../components/icon";
import { Menu, MenuContent, MenuTrigger } from "../components/menu";
import { SelectionPopoverToolbar } from "../components/selection-popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "../editor/editor";
import {
  EditorBlockMenu,
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuTrigger,
} from "../editor/editor-block-menu";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "../editor/editor-link";
import { EditorSelectionPopover } from "../editor/editor-selection-popover";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
} from "../editor/editor-slash-menu";
import { cn } from "../lib/utils";

const extensions = createEditorExtensions();

const slashItems = [
  { command: editorCommands.paragraph, label: "Text", keywords: ["paragraph"] },
  {
    command: editorCommands.heading1,
    label: "Heading 1",
    keywords: ["h1", "title"],
  },
  { command: editorCommands.heading2, label: "Heading 2", keywords: ["h2"] },
  { command: editorCommands.heading3, label: "Heading 3", keywords: ["h3"] },
  {
    command: editorCommands.bulletList,
    label: "Bulleted list",
    keywords: ["bullet list", "unordered", "ul"],
  },
  {
    command: editorCommands.orderedList,
    label: "Numbered list",
    keywords: ["ordered list", "ol"],
  },
  {
    command: editorCommands.taskList,
    label: "To-do list",
    keywords: ["checklist", "task list", "checkbox", "todo"],
  },
  {
    command: editorCommands.blockquote,
    label: "Quote",
    keywords: ["blockquote", "citation"],
  },
  {
    command: editorCommands.codeBlock,
    label: "Code block",
    keywords: ["snippet", "preformatted"],
  },
  {
    command: editorCommands.horizontalRule,
    label: "Divider",
    keywords: ["horizontal rule", "separator", "hr"],
  },
] satisfies EditorSlashItem[];

const formattingCommands = [
  {
    command: editorCommands.bold,
    label: "Bold",
    glyph: <Icon name="bold" />,
  },
  {
    command: editorCommands.italic,
    label: "Italic",
    glyph: <Icon name="italic" />,
  },
  {
    command: editorCommands.underline,
    label: "Underline",
    glyph: <Icon name="underline" />,
  },
  {
    command: editorCommands.strike,
    label: "Strikethrough",
    glyph: (
      <span aria-hidden="true" className="line-through">
        S
      </span>
    ),
  },
  {
    command: editorCommands.code,
    label: "Inline code",
    glyph: <Icon name="code" />,
  },
  {
    command: editorCommands.highlight,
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
  command: EditorCommand;
  label: string;
  glyph: ReactNode;
}[];

const blockActions = [
  { command: editorCommands.duplicateBlock, label: "Duplicate" },
  { command: editorCommands.moveBlockUp, label: "Move up" },
  { command: editorCommands.moveBlockDown, label: "Move down" },
  { command: editorCommands.deleteBlock, label: "Delete" },
] satisfies { command: EditorCommand; label: string }[];

const BlockActionItems = () =>
  blockActions.map(({ command, label }) => (
    <EditorBlockMenuItem command={command} key={label}>
      {label}
    </EditorBlockMenuItem>
  ));

const LabeledControl = ({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}) => (
  <Tooltip>
    <TooltipTrigger render={children} />
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const FormattingToolbar = () => (
  <EditorSelectionPopover>
    <SelectionPopoverToolbar aria-label="Text formatting">
      {formattingCommands.map(({ command, label, glyph }) => (
        <LabeledControl key={label} label={label}>
          <EditorToolbarButton aria-label={label} command={command}>
            {glyph}
          </EditorToolbarButton>
        </LabeledControl>
      ))}
      <EditorLink>
        <LabeledControl label="Link">
          <EditorLinkTrigger aria-label="Link" />
        </LabeledControl>
        <EditorLinkPopup>
          <EditorLinkForm>
            <EditorLinkInput
              aria-label="Link URL"
              placeholder="Paste or type a link"
            />
            <Button size="sm" type="submit">
              Apply
            </Button>
            <EditorLinkRemove aria-label="Remove link" />
          </EditorLinkForm>
        </EditorLinkPopup>
      </EditorLink>
    </SelectionPopoverToolbar>
  </EditorSelectionPopover>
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
  <Editor
    {...props}
    className={cn("rounded-lg border border-border bg-background", className)}
    data-slot="block-editor"
    extensions={extensions}
    readOnly={readOnly}
  >
    {readOnly ? null : (
      <>
        <div className="flex justify-end border-b border-border p-1">
          <Menu>
            <MenuTrigger render={<Button size="sm" variant="ghost" />}>
              Block actions
            </MenuTrigger>
            <MenuContent align="end">
              <BlockActionItems />
            </MenuContent>
          </Menu>
        </div>
        <FormattingToolbar />
        <EditorBlockMenuHandle>
          <EditorBlockMenu>
            <EditorBlockMenuTrigger aria-label="Block actions for hovered block" />
            <MenuContent align="start" side="inline-start">
              <BlockActionItems />
            </MenuContent>
          </EditorBlockMenu>
        </EditorBlockMenuHandle>
      </>
    )}
    <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:py-4 [&_.tiptap]:ps-12 [&_.tiptap]:pe-4" />
    {readOnly ? null : (
      <EditorSlashMenu items={slashItems}>
        <EditorSlashMenuPopup>
          <EditorSlashMenuList aria-label="Insert block">
            {(item) => <EditorSlashMenuItem key={item.label} value={item} />}
          </EditorSlashMenuList>
        </EditorSlashMenuPopup>
      </EditorSlashMenu>
    )}
  </Editor>
);

export { BlockEditor };

export type { BlockEditorProps };
