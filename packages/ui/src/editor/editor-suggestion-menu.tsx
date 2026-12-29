import {
  EditorSuggestionMenu as Menu,
  useEditorSuggestionQuery,
} from "@erbium-ui/react/editor";
import type {
  EditorSuggestionItem,
  EditorSuggestionMenuListProps,
  EditorSuggestionMenuRootProps,
} from "@erbium-ui/react/editor";
import type { ReactNode } from "react";

import { editorMenuPopupClassName } from "#classes/editor";
import { menuItemClassName, menuLabelClassName } from "#classes/menu";
import { useSearchHighlight } from "#hooks/use-search-highlight";
import { cn } from "#lib/utils";

const messages = {
  loading: "Searching…",
  pending: "Working…",
  empty: "No matches",
  error: "Could not complete the request. Edit the query to retry.",
  ready: null,
};

interface EditorSuggestionMenuProps extends Pick<
  EditorSuggestionMenuRootProps,
  "scopeKey" | "sources"
> {
  label: string;
  children?: (item: EditorSuggestionItem) => ReactNode;
}

const SuggestionList = (props: EditorSuggestionMenuListProps) => (
  <Menu.List
    ref={useSearchHighlight(useEditorSuggestionQuery(), { phrase: true })}
    {...props}
  />
);

/** One focus-preserving listbox for the editor's local and remote sources. */
const EditorSuggestionMenu = ({
  label,
  children,
  ...root
}: EditorSuggestionMenuProps) => (
  <Menu.Root {...root}>
    <Menu.Popup
      data-slot="editor-suggestion-menu-popup"
      data-not-typeset=""
      className={editorMenuPopupClassName}
    >
      <SuggestionList
        aria-label={label}
        data-slot="editor-suggestion-menu-list"
        className="flex flex-col"
      >
        {(item, index) => (
          <Menu.Item
            key={item.id}
            index={index}
            value={item}
            data-slot="editor-suggestion-menu-item"
            className={cn(
              menuItemClassName,
              "w-full text-start disabled:opacity-50"
            )}
          >
            {children?.(item) ?? (
              <>
                {item.label}
                {item.group !== undefined && (
                  <span className="ms-auto text-metadata text-muted-foreground">
                    {item.group}
                  </span>
                )}
              </>
            )}
          </Menu.Item>
        )}
      </SuggestionList>
      <Menu.Status>
        {(status) =>
          status === "ready" ? null : (
            <span className={cn(menuLabelClassName, "block")}>
              {messages[status]}
            </span>
          )
        }
      </Menu.Status>
    </Menu.Popup>
  </Menu.Root>
);

export { EditorSuggestionMenu };

export type { EditorSuggestionMenuProps };
