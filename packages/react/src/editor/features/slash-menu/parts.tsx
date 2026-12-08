import { useEffect, useId, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { createPortal } from "react-dom";

import { useEditorInstance } from "../../context";
import { registerSlashMenu } from "./extension";
import type { EditorSlashItem, SlashPopup } from "./extension";

interface EditorSlashMenuProps extends Omit<ComponentProps<"div">, "children"> {
  items: readonly EditorSlashItem[];
  itemClassName?: string;
  renderItem?: (item: EditorSlashItem) => ReactNode;
}

const scrollToOption = (option: HTMLButtonElement | null) => {
  option?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
};

const EditorSlashMenu = ({
  items,
  itemClassName,
  renderItem,
  ...props
}: EditorSlashMenuProps) => {
  const editor = useEditorInstance();
  const id = useId();
  const [popup, setPopup] = useState<SlashPopup | null>(null);

  useEffect(
    () =>
      editor && !editor.isDestroyed
        ? registerSlashMenu(editor, items, id, setPopup)
        : undefined,
    [editor, id, items]
  );

  return popup
    ? createPortal(
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The editor owns focus and keyboard navigation; a native select would consume both.
        <div {...props} id={id} role="listbox">
          {popup.items.map((item, index) => (
            <button
              aria-selected={index === popup.active}
              className={itemClassName}
              data-active={index === popup.active ? "" : undefined}
              id={`${id}-${index}`}
              key={item.action}
              onMouseDown={(event) => {
                if (event.button === 0) {
                  event.preventDefault();
                }
              }}
              onClick={() => {
                popup.choose(index);
              }}
              ref={index === popup.active ? scrollToOption : undefined}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A native option requires a select, which would take focus from the editor.
              role="option"
              tabIndex={-1}
              type="button"
            >
              {renderItem ? renderItem(item) : item.label}
            </button>
          ))}
        </div>,
        popup.host
      )
    : null;
};

export { EditorSlashMenu };

export type { EditorSlashMenuProps };

export type { EditorSlashItem } from "./extension";
