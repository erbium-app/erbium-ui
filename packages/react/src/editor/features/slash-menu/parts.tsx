import {
  createContext,
  use,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps, ReactNode } from "react";
import { createPortal } from "react-dom";

import { missingContext } from "../../../internal/dom";
import { useEditorInstance } from "../../context";
import { registerSlashMenu } from "./extension";
import type { EditorSlashItem, SlashPopup } from "./extension";

interface SlashMenuContextValue {
  id: string;
  popup: SlashPopup | null;
}

const SlashMenuContext = createContext<SlashMenuContextValue | undefined>(
  undefined
);

interface SlashMenuItemContextValue {
  item: EditorSlashItem;
  index: number;
}

const SlashMenuItemContext = createContext<
  SlashMenuItemContextValue | undefined
>(undefined);

interface EditorSlashMenuProps {
  /** The blocks the menu offers. Items the editor cannot insert are left out. */
  items: readonly EditorSlashItem[];
  children?: ReactNode;
}

/**
 * Opens on `/` through Tiptap Suggestion. The editor keeps focus: Arrow keys move, Enter
 * inserts, and Escape dismisses. Render an `Editor.SlashMenuPopup` inside.
 */
const EditorSlashMenu = ({ items, children }: EditorSlashMenuProps) => {
  const editor = useEditorInstance();
  const id = useId();
  const [popup, setPopup] = useState<SlashPopup | null>(null);
  const current = useRef(items);

  useEffect(() => {
    current.current = items;
  }, [items]);

  useEffect(
    () =>
      editor && !editor.isDestroyed
        ? registerSlashMenu(editor, () => current.current, id, setPopup)
        : undefined,
    [editor, id]
  );

  const menu = useMemo(() => ({ id, popup }), [id, popup]);

  return <SlashMenuContext value={menu}>{children}</SlashMenuContext>;
};

interface EditorSlashMenuPopupProps extends Omit<
  ComponentProps<"div">,
  "children"
> {
  /** Renders each matching item, usually as an `Editor.SlashMenuItem`. */
  children?: (item: EditorSlashItem) => ReactNode;
}

const renderLabel = ({ label }: EditorSlashItem) => (
  <EditorSlashMenuItem>{label}</EditorSlashMenuItem>
);

/** The listbox of matching items, positioned at the slash. Renders only while open. */
const EditorSlashMenuPopup = ({
  children = renderLabel,
  ...props
}: EditorSlashMenuPopupProps) => {
  const menu = use(SlashMenuContext);
  const popup = menu?.popup ?? null;

  const options = useMemo(
    () => popup?.items.map((item, index) => ({ item, index })) ?? [],
    [popup]
  );

  if (menu === undefined) {
    return missingContext("Editor.SlashMenuPopup", "<Editor.SlashMenu>");
  }

  return popup
    ? createPortal(
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The editor owns focus and keyboard navigation; a native select would consume both.
        <div {...props} id={menu.id} role="listbox">
          {options.map((option) => (
            <SlashMenuItemContext key={option.item.action} value={option}>
              {children(option.item)}
            </SlashMenuItemContext>
          ))}
        </div>,
        popup.host
      )
    : null;
};

const scrollToOption = (option: HTMLButtonElement | null) => {
  option?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
};

type EditorSlashMenuItemProps = Omit<
  ComponentProps<"button">,
  "id" | "role" | "type"
>;

/** An option. Highlighted options carry `aria-selected` and `data-highlighted`. */
const EditorSlashMenuItem = ({
  onClick,
  onMouseDown,
  ...props
}: EditorSlashMenuItemProps) => {
  const menu = use(SlashMenuContext);
  const option = use(SlashMenuItemContext);

  if (menu === undefined || option === undefined) {
    return missingContext("Editor.SlashMenuItem", "<Editor.SlashMenuPopup>");
  }

  const highlighted = menu.popup?.active === option.index;

  return (
    <button
      {...props}
      aria-selected={highlighted}
      data-highlighted={highlighted ? "" : undefined}
      id={`${menu.id}-${option.index}`}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          menu.popup?.choose(option.index);
        }
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);

        // Keep focus and the trigger in the editor.
        if (event.button === 0) {
          event.preventDefault();
        }
      }}
      ref={highlighted ? scrollToOption : undefined}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A native option requires a select, which would take focus from the editor.
      role="option"
      tabIndex={-1}
      type="button"
    />
  );
};

export { EditorSlashMenu, EditorSlashMenuItem, EditorSlashMenuPopup };

export type {
  EditorSlashMenuItemProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuProps,
};

export type { EditorSlashItem } from "./extension";
