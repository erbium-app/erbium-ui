import { useRender } from "@base-ui/react/use-render";
import {
  createContext,
  use,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { createPortal } from "react-dom";

import { missingContext } from "../../internal/dom";
import { resolveStateProp } from "../../internal/resolve";
import type { StateProp } from "../../internal/resolve";
import { useEditorInstance } from "../context";
import { registerSlashMenu } from "./plugin";
import type { EditorSlashItem, SlashPopup } from "./plugin";

interface SlashMenuContextValue {
  id: string;
  popup: SlashPopup | null;
}

const SlashMenuContext = createContext<SlashMenuContextValue | undefined>(
  undefined
);

const useSlashMenuContext = (part: string) =>
  use(SlashMenuContext) ?? missingContext(part, "<EditorSlashMenu.Root>");

interface EditorSlashMenuRootProps {
  /** The blocks the menu offers. Items the editor cannot insert are left out. */
  items: readonly EditorSlashItem[];
  children?: ReactNode;
}

/**
 * Opens on `/` through Tiptap Suggestion. The editor keeps focus: Arrow keys move, Enter
 * inserts, and Escape dismisses. A new `items` array does not reset an open menu.
 */
const EditorSlashMenuRoot = ({ items, children }: EditorSlashMenuRootProps) => {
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

type EditorSlashMenuPopupProps = useRender.ComponentProps<"div">;

/** The popup at the slash, positioned by Tiptap Suggestion. Renders only while open. */
const EditorSlashMenuPopup = ({
  render,
  ...props
}: EditorSlashMenuPopupProps): ReactElement | null => {
  const { popup } = useSlashMenuContext("EditorSlashMenu.Popup");
  const element = useRender({ render, props, defaultTagName: "div" });

  return popup ? createPortal(element, popup.host) : null;
};

interface EditorSlashMenuListProps extends Omit<
  useRender.ComponentProps<"div">,
  "children" | "id" | "role"
> {
  /** Renders each matching item, usually as an `EditorSlashMenu.Item`. */
  children?: (item: EditorSlashItem, index: number) => ReactNode;
}

const renderItem = (item: EditorSlashItem, index: number) => (
  <EditorSlashMenuItem index={index} key={item.label} value={item} />
);

/** The listbox of matching items. The editor's text field controls it. */
const EditorSlashMenuList = ({
  children = renderItem,
  render,
  ...props
}: EditorSlashMenuListProps) => {
  const { id, popup } = useSlashMenuContext("EditorSlashMenu.List");

  return useRender({
    render,
    defaultTagName: "div",
    props: {
      ...props,
      children: popup?.items.map((item, index): ReactNode =>
        children(item, index)
      ),
      id,
      role: "listbox",
    },
  });
};

interface EditorSlashMenuItemState extends Record<string, unknown> {
  /** Whether the item is the keyboard-highlighted option. */
  highlighted: boolean;
}

interface EditorSlashMenuItemProps extends Omit<
  useRender.ComponentProps<"button", EditorSlashMenuItemState>,
  "className" | "value"
> {
  /** The item this option inserts. Defaults its label as the content. */
  value: EditorSlashItem;
  /**
   * The option's position in the list, from the List's children function. Without it the option
   * finds `value` in the list by reference.
   */
  index?: number;
  className?: StateProp<string | undefined, EditorSlashMenuItemState>;
}

const scrollToOption = (option: HTMLButtonElement | null) => {
  option?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
};

/** An option. The highlighted option has `aria-selected` and `data-highlighted`. */
const EditorSlashMenuItem = ({
  value,
  index: indexProp,
  className,
  children,
  render,
  onClick,
  onMouseDown,
  ...props
}: EditorSlashMenuItemProps) => {
  const { id, popup } = useSlashMenuContext("EditorSlashMenu.Item");
  const index = indexProp ?? popup?.items.indexOf(value) ?? -1;
  const highlighted = index !== -1 && popup?.active === index;
  const state: EditorSlashMenuItemState = { highlighted };

  return useRender({
    render,
    state,
    defaultTagName: "button",
    props: {
      ...props,
      children: children ?? value.label,
      className: resolveStateProp(className, state),
      "aria-selected": highlighted,
      id: `${id}-${index}`,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);

        if (!event.defaultPrevented && index !== -1) {
          popup?.choose(index);
        }
      },
      onMouseDown: (event: MouseEvent<HTMLButtonElement>) => {
        onMouseDown?.(event);

        // Keep focus and the trigger in the editor.
        if (event.button === 0) {
          event.preventDefault();
        }
      },
      ref: highlighted ? scrollToOption : undefined,
      role: "option",
      tabIndex: -1,
      type: "button" as const,
    },
  });
};

export {
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
  EditorSlashMenuRoot,
};

export type {
  EditorSlashMenuItemProps,
  EditorSlashMenuItemState,
  EditorSlashMenuListProps,
  EditorSlashMenuPopupProps,
  EditorSlashMenuRootProps,
};

export type { EditorSlashItem } from "./plugin";
