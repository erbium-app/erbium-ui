import type { ReactNode } from "react";

import type { EditorCommand } from "#editor/core";
import {
  EditorSuggestionMenuRoot,
  EditorSuggestionMenuList,
  EditorSuggestionMenuItem,
} from "#editor/suggestion/parts";
import type {
  EditorSuggestionMenuListProps,
  EditorSuggestionMenuItemProps,
} from "#editor/suggestion/parts";

interface EditorSlashItem {
  command: EditorCommand;
  label: string;
  keywords?: readonly string[];
  id?: string;
}

interface EditorSlashMenuRootProps {
  items: readonly EditorSlashItem[];
  children?: ReactNode;
}

const identified = (item: EditorSlashItem) => ({
  ...item,
  id: item.id ?? item.label,
});

const EditorSlashMenuRoot = ({ items, children }: EditorSlashMenuRootProps) => (
  <EditorSuggestionMenuRoot
    scopeKey="page"
    hideEmpty
    sources={{ "/": { allowSpaces: true, items: items.map(identified) } }}
  >
    {children}
  </EditorSuggestionMenuRoot>
);

type EditorSlashMenuListProps = Omit<
  EditorSuggestionMenuListProps,
  "children"
> & {
  children?: (item: EditorSlashItem, index: number) => ReactNode;
};

const EditorSlashMenuList = ({
  children,
  ...props
}: EditorSlashMenuListProps) => (
  <EditorSuggestionMenuList {...props}>
    {children
      ? (item, index): ReactNode =>
          "command" in item ? children(item, index) : null
      : undefined}
  </EditorSuggestionMenuList>
);

type EditorSlashMenuItemProps = Omit<EditorSuggestionMenuItemProps, "value"> & {
  value: EditorSlashItem;
};

const EditorSlashMenuItem = ({ value, ...props }: EditorSlashMenuItemProps) => (
  <EditorSuggestionMenuItem {...props} value={identified(value)} />
);

export { EditorSlashMenuRoot, EditorSlashMenuList, EditorSlashMenuItem };

export { EditorSuggestionMenuPopup as EditorSlashMenuPopup } from "#editor/suggestion/parts";

export type {
  EditorSlashItem,
  EditorSlashMenuRootProps,
  EditorSlashMenuListProps,
  EditorSlashMenuItemProps,
};

export type {
  EditorSuggestionMenuPopupProps as EditorSlashMenuPopupProps,
  EditorSuggestionMenuItemState as EditorSlashMenuItemState,
} from "#editor/suggestion/parts";
