import { Autocomplete } from "@base-ui/react/autocomplete";
import { useRender } from "@base-ui/react/use-render";
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { createPortal } from "react-dom";

import { useEditorInstance, useEditorReadOnly } from "#editor/context";
import { missingContext } from "#internal/dom";
import { resolveStateProp } from "#internal/resolve";
import type { StateProp } from "#internal/resolve";

import { registerSuggestions } from "./plugin";
import type { Popup } from "./plugin";
import type { EditorSuggestionItem, EditorSuggestionSources } from "./source";

interface SuggestionMenuContextValue {
  id: string;
  popup: Popup | null;
}

const SuggestionMenuContext = createContext<
  SuggestionMenuContextValue | undefined
>(undefined);

const useSuggestionMenuContext = (part: string) =>
  use(SuggestionMenuContext) ??
  missingContext(part, "<EditorSuggestionMenu.Root>");

/** What was typed after the trigger, such as `head` in `/head`. Empty while the menu is closed. */
const useEditorSuggestionQuery = () =>
  useSuggestionMenuContext("useEditorSuggestionQuery").popup?.query ?? "";

interface EditorSuggestionMenuRootProps {
  sources: EditorSuggestionSources;
  /** Change when the chat, permission set or provider identity changes. */
  scopeKey: string;
  hideEmpty?: boolean;
  children?: ReactNode;
}

const EditorSuggestionMenuRoot = ({
  sources,
  scopeKey,
  hideEmpty = false,
  children,
}: EditorSuggestionMenuRootProps) => {
  const editor = useEditorInstance();
  const readOnly = useEditorReadOnly(editor);
  const id = useId();
  const [popup, setPopup] = useState<Popup | null>(null);
  const getSources = useEffectEvent(() => sources);
  const { contains } = Autocomplete.useFilter({ sensitivity: "base" });
  const triggers = readOnly ? "" : Object.keys(sources).toSorted().join("");

  const registration = useRef<ReturnType<typeof registerSuggestions> | null>(
    null
  );

  useEffect(() => {
    const instance =
      editor && !editor.isDestroyed && triggers.length > 0
        ? registerSuggestions(editor, {
            id,
            scopeKey,
            hideEmpty,
            contains,
            setPopup,
            sources: () => getSources(),
          })
        : null;

    registration.current = instance;

    return () => {
      registration.current = null;
      instance?.dispose();
    };
  }, [editor, id, scopeKey, hideEmpty, contains, triggers]);

  const mentions = sources["@"]?.local;
  const commands = sources["/"]?.local;
  useEffect(() => {
    registration.current?.refresh({ "@": mentions, "/": commands });
  }, [mentions, commands]);

  const menu = useMemo(() => ({ id, popup }), [id, popup]);

  return <SuggestionMenuContext value={menu}>{children}</SuggestionMenuContext>;
};

type EditorSuggestionMenuPopupProps = useRender.ComponentProps<"div">;

/** The popup at the active trigger, positioned by Tiptap Suggestion. Renders only while open. */
const EditorSuggestionMenuPopup = ({
  render,
  ...props
}: EditorSuggestionMenuPopupProps): ReactElement | null => {
  const { popup } = useSuggestionMenuContext("EditorSuggestionMenu.Popup");
  const element = useRender({ render, props, defaultTagName: "div" });

  return popup ? createPortal(element, popup.host) : null;
};

interface EditorSuggestionMenuListProps extends Omit<
  useRender.ComponentProps<"div">,
  "children" | "id" | "role"
> {
  /** Renders each matching item, usually as an `EditorSuggestionMenu.Item`. */
  children?: (item: EditorSuggestionItem, index: number) => ReactNode;
}

const renderItem = (item: EditorSuggestionItem, index: number) => (
  <EditorSuggestionMenuItem index={index} key={item.id} value={item} />
);

/** The listbox of matching items. The editor's text field controls it. */
const EditorSuggestionMenuList = ({
  children = renderItem,
  render,
  ...props
}: EditorSuggestionMenuListProps) => {
  const { id, popup } = useSuggestionMenuContext("EditorSuggestionMenu.List");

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
      "aria-busy": popup?.status === "loading",
    },
  });
};

interface EditorSuggestionMenuItemState extends Record<string, unknown> {
  /** Whether the item is the keyboard-highlighted option. */
  highlighted: boolean;
}

interface EditorSuggestionMenuItemProps extends Omit<
  useRender.ComponentProps<"button", EditorSuggestionMenuItemState>,
  "className" | "value"
> {
  /** The item this option inserts. Defaults its label as the content. */
  value: EditorSuggestionItem;
  /**
   * The option's position in the list, from the List's children function. Without it the option
   * finds `value` by stable ID.
   */
  index?: number;
  className?: StateProp<string | undefined, EditorSuggestionMenuItemState>;
}

const scrollToOption = (option: HTMLButtonElement | null) => {
  option?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
};

/** An option. The highlighted option has `aria-selected` and `data-highlighted`. */
const EditorSuggestionMenuItem = ({
  value,
  index: indexProp,
  className,
  children,
  render,
  onClick,
  onMouseDown,
  ...props
}: EditorSuggestionMenuItemProps) => {
  const { id, popup } = useSuggestionMenuContext("EditorSuggestionMenu.Item");

  const index =
    indexProp ?? popup?.items.findIndex((item) => item.id === value.id) ?? -1;

  const highlighted = index !== -1 && popup?.active === index;
  const state: EditorSuggestionMenuItemState = { highlighted };

  return useRender({
    render,
    state,
    defaultTagName: "button",
    props: {
      ...props,
      children: children ?? value.label,
      className: resolveStateProp(className, state),
      "aria-selected": highlighted,
      "aria-disabled": value.disabled,
      disabled: value.disabled,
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

const EditorSuggestionMenuStatus = ({
  children,
}: {
  children: (status: Popup["status"]) => ReactNode;
}) => {
  const { popup } = useSuggestionMenuContext("EditorSuggestionMenu.Status");

  return popup ? <output>{children(popup.status)}</output> : null;
};

export {
  EditorSuggestionMenuStatus,
  EditorSuggestionMenuItem,
  EditorSuggestionMenuList,
  EditorSuggestionMenuPopup,
  EditorSuggestionMenuRoot,
  useEditorSuggestionQuery,
};

export type {
  EditorSuggestionMenuItemProps,
  EditorSuggestionMenuItemState,
  EditorSuggestionMenuListProps,
  EditorSuggestionMenuPopupProps,
  EditorSuggestionMenuRootProps,
};
