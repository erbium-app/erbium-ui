import { Menu } from "@base-ui/react/menu";
import { Toolbar } from "@base-ui/react/toolbar";

import {
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuRoot,
  EditorBlockMenuTrigger,
} from "./block-menu/parts";
import {
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkPortal,
  EditorLinkPositioner,
  EditorLinkRemove,
  EditorLinkRoot,
  EditorLinkTrigger,
} from "./link/parts";
import { EditorRoot, EditorRootContent } from "./parts";
import { EditorSelectionPopoverRoot } from "./selection-popover/parts";
import { EditorSelectionPreview } from "./selection-popover/preview";
import {
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
  EditorSlashMenuRoot,
} from "./slash-menu/parts";
import {
  EditorSuggestionMenuRoot,
  EditorSuggestionMenuPopup,
  EditorSuggestionMenuItem,
  EditorSuggestionMenuList,
  EditorSuggestionMenuStatus,
} from "./suggestion/parts";
import { EditorTableOfContentsRoot } from "./table-of-contents/parts";
import { EditorToolbarButton } from "./toolbar/parts";

/** The editor instance and its editing surface. */
const Editor = {
  Content: EditorRootContent,
  Root: EditorRoot,
};

/** A static Base UI toolbar whose buttons run editor commands. */
const EditorToolbar = {
  Button: EditorToolbarButton,
  Group: Toolbar.Group,
  Root: Toolbar.Root,
  Separator: Toolbar.Separator,
};

/**
 * A selection popover that follows the editor's selection. `Root` binds the editor's source; compose
 * its views with `SelectionPopover` from `@erbium-ui/react/selection-popover`.
 */
const EditorSelectionPopover = {
  Root: EditorSelectionPopoverRoot,
  Preview: EditorSelectionPreview,
};

/** A link form for the selection or the link around a caret. */
const EditorLink = {
  Form: EditorLinkForm,
  Input: EditorLinkInput,
  Popup: EditorLinkPopup,
  Portal: EditorLinkPortal,
  Positioner: EditorLinkPositioner,
  Remove: EditorLinkRemove,
  Root: EditorLinkRoot,
  Trigger: EditorLinkTrigger,
};

const EditorSuggestionMenu = {
  Root: EditorSuggestionMenuRoot,
  Popup: EditorSuggestionMenuPopup,
  List: EditorSuggestionMenuList,
  Item: EditorSuggestionMenuItem,
  Status: EditorSuggestionMenuStatus,
};

/** The insert menu opened by `/`. */
const EditorSlashMenu = {
  Item: EditorSlashMenuItem,
  List: EditorSlashMenuList,
  Popup: EditorSlashMenuPopup,
  Root: EditorSlashMenuRoot,
};

/**
 * The drag handle beside each top-level block and its menu: `Handle` follows the hovered block,
 * `Root` selects it when the menu opens, and `Item` runs a command on it. `Portal`, `Positioner`,
 * and `Popup` are Base UI's menu parts.
 */
const EditorBlockMenu = {
  Handle: EditorBlockMenuHandle,
  Item: EditorBlockMenuItem,
  Popup: Menu.Popup,
  Portal: Menu.Portal,
  Positioner: Menu.Positioner,
  Root: EditorBlockMenuRoot,
  Trigger: EditorBlockMenuTrigger,
};

/**
 * A table of contents of the editor's headings. `Root` binds the editor's source; compose its views
 * with `TableOfContents` from `@erbium-ui/react/table-of-contents`.
 */
const EditorTableOfContents = {
  Root: EditorTableOfContentsRoot,
};

export {
  Editor,
  EditorBlockMenu,
  EditorLink,
  EditorSelectionPopover,
  EditorSlashMenu,
  EditorSuggestionMenu,
  EditorTableOfContents,
  EditorToolbar,
};

export { createEditorSelectionAnchor } from "./selection-popover/target";

export { useEditorSelectionTarget } from "./selection-popover/parts";

export { useEditorSuggestionQuery } from "./suggestion/parts";

export { useEditorSelectionSource } from "./selection-popover/source";

export { useEditorHeadingsSource } from "./table-of-contents/source";

export { useEditorInstance } from "./context";

export { useEditorBlockType } from "./block-type/use-block-type";

export { useEditorSelectionText } from "./use-selection-text";

export { createEditorReferenceView } from "./reference/view";

export { useEditorAttachments } from "./attachments";

export { useEditorCommand } from "./use-editor-command";
