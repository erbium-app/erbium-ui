import {
  editorCommands,
  insertEditorBlock,
  turnIntoEditorBlock,
  useEditorBlockType,
  useEditorCommand,
} from "@erbium-ui/react/editor";
import type {
  EditorBlockType,
  EditorCommand,
  EditorRootProps,
  EditorSlashItem,
} from "@erbium-ui/react/editor";
import {
  createPageBlocks,
  editorTableCommands,
} from "@erbium-ui/react/editor/blocks";
import { useSelectionPopoverPopupElement } from "@erbium-ui/react/selection-popover";
import type { ReactElement, ReactNode } from "react";

import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  Menu,
  MenuContent,
  MenuTrigger,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuSeparator,
} from "#components/menu";
import { SelectionPopoverToolbar } from "#components/selection-popover";
import { Toolbar, ToolbarButton } from "#components/toolbar";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
  useEditorInstance,
} from "#editor/editor";
import {
  EditorBlockMenu,
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuTrigger,
} from "#editor/editor-block-menu";
import { EditorCallout } from "#editor/editor-callout";
import { EditorCodeBlock } from "#editor/editor-code-block";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "#editor/editor-link";
import { EditorSelectionPopover } from "#editor/editor-selection-popover";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
} from "#editor/editor-slash-menu";
import { cn } from "#lib/utils";

const extensions = createEditorExtensions({
  codeBlock: EditorCodeBlock,
  extensions: createPageBlocks({ callout: EditorCallout }),
  selectBlocks: true,
});

const blockTypes = [
  { type: "paragraph", label: "Text", keywords: ["paragraph"] },
  {
    type: "heading1",
    label: "Heading 1",
    keywords: ["h1", "title"],
  },
  { type: "heading2", label: "Heading 2", keywords: ["h2"] },
  { type: "heading3", label: "Heading 3", keywords: ["h3"] },
  {
    type: "bulletList",
    label: "Bulleted list",
    keywords: ["bullet list", "unordered", "ul"],
  },
  {
    type: "orderedList",
    label: "Numbered list",
    keywords: ["ordered list", "ol"],
  },
  {
    type: "taskList",
    label: "To-do list",
    keywords: ["checklist", "task list", "checkbox", "todo"],
  },
  {
    type: "blockquote",
    label: "Quote",
    keywords: ["blockquote", "citation"],
  },
  {
    type: "codeBlock",
    label: "Code block",
    keywords: ["snippet", "preformatted"],
  },
  {
    type: "toggle",
    label: "Toggle",
    keywords: ["collapse", "details", "disclosure"],
  },
  {
    type: "callout",
    label: "Callout",
    keywords: ["note", "info", "warning", "admonition"],
  },
  {
    type: "table",
    label: "Table",
    keywords: ["grid", "rows", "columns"],
  },
  {
    type: "horizontalRule",
    label: "Divider",
    keywords: ["horizontal rule", "separator", "hr"],
  },
] satisfies (Omit<EditorSlashItem, "command"> & { type: EditorBlockType })[];

const insertItems = blockTypes.map(({ type, ...item }) => ({
  ...item,
  command: insertEditorBlock(type),
}));

const conversions = blockTypes.flatMap(({ type, label }) =>
  type === "horizontalRule" || type === "table"
    ? []
    : [{ label, command: turnIntoEditorBlock(type) }]
);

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
    glyph: <Icon name="strikethrough" />,
  },
  {
    command: editorCommands.code,
    label: "Inline code",
    glyph: <Icon name="code" />,
  },
  {
    command: editorCommands.highlight,
    label: "Highlight",
    glyph: <Icon name="highlighter" />,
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

const tableActions = [
  { command: editorTableCommands.addRowBefore, label: "Insert row above" },
  { command: editorTableCommands.addRowAfter, label: "Insert row below" },
  {
    command: editorTableCommands.addColumnBefore,
    label: "Insert column before",
  },
  { command: editorTableCommands.addColumnAfter, label: "Insert column after" },
  { command: editorTableCommands.toggleHeaderRow, label: "Header row" },
  { command: editorTableCommands.deleteRow, label: "Delete row" },
  { command: editorTableCommands.deleteColumn, label: "Delete column" },
  { command: editorTableCommands.deleteTable, label: "Delete table" },
] satisfies { command: EditorCommand; label: string }[];

const CommandItems = ({
  items,
}: {
  items: { command: EditorCommand; label: string }[];
}) =>
  items.map(({ command, label }) => (
    <EditorBlockMenuItem key={label} command={command}>
      {label}
    </EditorBlockMenuItem>
  ));

const TableActions = () => {
  const { enabled } = useEditorCommand(editorTableCommands.deleteTable);

  return enabled ? (
    <MenuSub>
      <MenuSubTrigger>Table</MenuSubTrigger>
      <MenuSubContent>
        <CommandItems items={tableActions} />
      </MenuSubContent>
    </MenuSub>
  ) : null;
};

const ConversionMenu = () => {
  const popup = useSelectionPopoverPopupElement();
  const type = useEditorBlockType();

  const label =
    type === "mixed"
      ? "Mixed"
      : blockTypes.find((block) => block.type === type)?.label;

  const editor = useEditorInstance();

  return (
    <Menu modal={false}>
      <MenuTrigger render={<ToolbarButton size="sm" />}>
        {label ?? "Turn into"}
        <Icon name="arrow-down-01" />
      </MenuTrigger>
      <MenuContent
        align="start"
        container={popup ?? undefined}
        finalFocus={() => editor?.view.dom ?? false}
      >
        <CommandItems items={conversions} />
      </MenuContent>
    </Menu>
  );
};

const BlockActionItems = () => (
  <>
    <MenuSub>
      <MenuSubTrigger>Insert block</MenuSubTrigger>
      <MenuSubContent>
        <CommandItems items={insertItems} />
      </MenuSubContent>
    </MenuSub>
    <MenuSub>
      <MenuSubTrigger>Turn into</MenuSubTrigger>
      <MenuSubContent>
        <CommandItems items={conversions} />
      </MenuSubContent>
    </MenuSub>
    <TableActions />
    <MenuSeparator />
    <CommandItems items={blockActions} />
  </>
);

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

const DocumentControls = () => (
  <div className="flex items-center justify-between gap-related px-3 pt-2">
    <Menu>
      <MenuTrigger render={<Button size="sm" variant="ghost" />}>
        Block actions
        <Icon name="arrow-down-01" />
      </MenuTrigger>
      <MenuContent align="start">
        <BlockActionItems />
      </MenuContent>
    </Menu>
    <Toolbar aria-label="Document history">
      <LabeledControl label="Undo">
        <EditorToolbarButton aria-label="Undo" command={editorCommands.undo}>
          <Icon name="rotate-ccw" className="rtl:-scale-x-100" />
        </EditorToolbarButton>
      </LabeledControl>
      <LabeledControl label="Redo">
        <EditorToolbarButton aria-label="Redo" command={editorCommands.redo}>
          <Icon name="rotate-cw" className="rtl:-scale-x-100" />
        </EditorToolbarButton>
      </LabeledControl>
    </Toolbar>
  </div>
);

const FormattingToolbar = ({ children }: { children?: ReactNode }) => (
  <EditorSelectionPopover>
    <SelectionPopoverToolbar aria-label="Text formatting">
      {children}
      <ConversionMenu />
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
            <Button type="submit">Apply</Button>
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
> & {
  /** App actions rendered inside the floating selection toolbar. */
  selectionActions?: ReactNode;
};

const BlockEditor = ({
  className,
  selectionActions,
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
        <DocumentControls />
        <FormattingToolbar>{selectionActions}</FormattingToolbar>
        <EditorBlockMenuHandle>
          <EditorBlockMenu>
            <EditorBlockMenuTrigger
              aria-label="Insert block here"
              className="cursor-pointer active:cursor-pointer"
            >
              <Icon name="plus" />
            </EditorBlockMenuTrigger>
            <MenuContent align="start" side="inline-start">
              <CommandItems items={insertItems} />
            </MenuContent>
          </EditorBlockMenu>
          <EditorBlockMenu selectBlocks>
            <EditorBlockMenuTrigger aria-label="Block actions for hovered block" />
            <MenuContent align="start" side="inline-start">
              <BlockActionItems />
            </MenuContent>
          </EditorBlockMenu>
        </EditorBlockMenuHandle>
      </>
    )}
    <EditorContent
      data-placeholder={
        readOnly ? undefined : "Start writing or type / for commands"
      }
      className="before:inset-s-16 before:top-4 [&_.tiptap]:min-h-32 [&_.tiptap]:py-4 [&_.tiptap]:ps-16 [&_.tiptap]:pe-4"
    />
    {readOnly ? null : (
      <EditorSlashMenu items={insertItems}>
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
