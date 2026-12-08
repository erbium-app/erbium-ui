import type {
  EditorBlockAction as BlockAction,
  EditorCommandProps,
  EditorRootProps,
  EditorSlashItem,
} from "@erbium-ui/react/editor";
import type { ReactElement, ReactNode } from "react";

import { Button } from "../components/button";
import { Icon } from "../components/icon";
import { Menu, MenuContent, MenuTrigger } from "../components/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip";
import {
  createEditorExtensions,
  Editor,
  EditorCommand,
  EditorContent,
} from "../editor/editor";
import {
  EditorBlockAction,
  EditorBlockHandle,
  EditorBlockMenu,
  EditorBlockMenuTrigger,
} from "../editor/editor-block-menu";
import {
  EditorLink,
  EditorLinkApply,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "../editor/editor-link";
import { EditorSelectionToolbar } from "../editor/editor-selection-toolbar";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuPopup,
} from "../editor/editor-slash-menu";
import { cn } from "../lib/utils";

const extensions = createEditorExtensions();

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

const blockActions = [
  { action: "duplicate", label: "Duplicate" },
  { action: "moveUp", label: "Move up" },
  { action: "moveDown", label: "Move down" },
  { action: "delete", label: "Delete" },
] satisfies { action: BlockAction; label: string }[];

const BlockActionItems = () =>
  blockActions.map(({ action, label }) => (
    <EditorBlockAction action={action} key={action}>
      {label}
    </EditorBlockAction>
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
  <EditorSelectionToolbar aria-label="Text formatting">
    {formattingCommands.map(({ action, label, glyph }) => (
      <LabeledControl key={action} label={label}>
        <EditorCommand action={action} aria-label={label}>
          {glyph}
        </EditorCommand>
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
          <EditorLinkApply>Apply</EditorLinkApply>
          <EditorLinkRemove aria-label="Remove link" />
        </EditorLinkForm>
      </EditorLinkPopup>
    </EditorLink>
  </EditorSelectionToolbar>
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
    {!readOnly && (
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
    )}
    {!readOnly && <FormattingToolbar />}
    {!readOnly && (
      <EditorBlockHandle>
        <EditorBlockMenu>
          <EditorBlockMenuTrigger aria-label="Block actions for hovered block" />
          <MenuContent align="start" side="inline-start">
            <BlockActionItems />
          </MenuContent>
        </EditorBlockMenu>
      </EditorBlockHandle>
    )}
    <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:py-4 [&_.tiptap]:ps-12 [&_.tiptap]:pe-4" />
    {!readOnly && (
      <EditorSlashMenu items={slashItems}>
        <EditorSlashMenuPopup aria-label="Insert block">
          {({ label }) => <EditorSlashMenuItem>{label}</EditorSlashMenuItem>}
        </EditorSlashMenuPopup>
      </EditorSlashMenu>
    )}
  </Editor>
);

export { BlockEditor };

export type { BlockEditorProps };
