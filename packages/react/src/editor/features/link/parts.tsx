import { Input } from "@base-ui/react/input";
import { Popover } from "@base-ui/react/popover";
import { Toolbar } from "@base-ui/react/toolbar";
import type { Editor, EditorEvents } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ComponentProps,
  Dispatch,
  ReactNode,
  RefObject,
  SetStateAction,
} from "react";

import { missingContext } from "../../../internal/dom";
import {
  EditorSelectionToolbarContext,
  useEditorInstance,
} from "../../context";
import {
  applyLink,
  canEditLink,
  getLinkTarget,
  mapLinkTarget,
  removeLink,
} from "./actions";
import type { LinkTarget } from "./actions";

// The open form. Parts read state and call actions; only Editor.Link knows how they work.
interface LinkFormContextValue {
  state: {
    target: LinkTarget;
    href: string;
    invalid: boolean;
  };
  actions: {
    setHref: (href: string) => void;
    apply: () => void;
    remove: () => void;
  };
  meta: {
    input: RefObject<HTMLInputElement | null>;
  };
}

const LinkFormContext = createContext<LinkFormContextValue | null | undefined>(
  undefined
);

const useLinkForm = (part: string) => {
  const form = use(LinkFormContext);

  return form === undefined ? missingContext(part, "<Editor.Link>") : form;
};

interface EditorLinkProps extends Pick<
  Popover.Root.Props,
  "onOpenChange" | "onOpenChangeComplete"
> {
  children?: ReactNode;
}

// Follows document changes and drops the target once its text is gone.
const followLinkTarget = (
  editor: Editor,
  setTarget: Dispatch<SetStateAction<LinkTarget | null>>
) => {
  const follow = ({ transaction }: EditorEvents["transaction"]) => {
    if (transaction.docChanged) {
      setTarget((current) =>
        current ? mapLinkTarget(current, transaction.mapping) : null
      );
    }
  };

  editor.on("transaction", follow);

  return () => {
    editor.off("transaction", follow);
  };
};

/**
 * A link editor for the selected text, or for the link around a caret. Opening captures the
 * target, maps it across document changes, and closes when its text is removed.
 */
const EditorLink = ({
  onOpenChange,
  onOpenChangeComplete,
  children,
}: EditorLinkProps) => {
  const editor = useEditorInstance();
  const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<LinkTarget | null>(null);
  const [href, setHref] = useState("");
  const [invalid, setInvalid] = useState(false);

  const editable = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      current?.isEditable === true && !current.isDestroyed,
  });

  const open = target !== null && editable === true;
  const tracking = target !== null;

  useEffect(
    () =>
      editor && tracking ? followLinkTarget(editor, setTarget) : undefined,
    [editor, tracking]
  );

  const form = useMemo(() => {
    if (!editor || target === null) {
      return null;
    }

    return {
      state: { target, href, invalid },
      actions: {
        setHref: (next: string) => {
          setHref(next);
          setInvalid(false);
        },
        apply: () => {
          if (applyLink(editor, target, href)) {
            setTarget(null);
          } else {
            setInvalid(true);
            input.current?.focus();
          }
        },
        remove: () => {
          if (removeLink(editor, target)) {
            setTarget(null);
          }
        },
      },
      meta: { input },
    } satisfies LinkFormContextValue;
  }, [editor, href, invalid, target]);

  return (
    <Popover.Root
      modal={false}
      onOpenChangeComplete={onOpenChangeComplete}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);

        if (details.isCanceled || !editor) {
          return;
        }

        if (next) {
          const captured = canEditLink(editor)
            ? getLinkTarget(editor.state)
            : null;

          if (captured) {
            setTarget(captured);
            setHref(captured.href);
            setInvalid(false);
          } else {
            details.cancel();
          }

          return;
        }

        setTarget(null);

        // Escape and the trigger return to the text; an outside press keeps its own focus.
        if (
          (details.reason === "escape-key" ||
            details.reason === "trigger-press") &&
          editor.isEditable &&
          !editor.isDestroyed
        ) {
          editor.commands.focus();
        }
      }}
      open={open}
    >
      <LinkFormContext value={form}>{children}</LinkFormContext>
    </Popover.Root>
  );
};

type EditorLinkTriggerProps = Toolbar.Button.Props;

/** A toolbar button that opens the link form. Pressed while the selection is in a link. */
const EditorLinkTrigger = ({
  disabled,
  onMouseDown,
  ...props
}: EditorLinkTriggerProps) => {
  const editor = useEditorInstance();

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      active: current?.isActive("link") ?? false,
      enabled: current !== null && canEditLink(current),
    }),
  });

  const blocked = disabled === true || state?.enabled !== true;

  return (
    <Toolbar.Button
      {...props}
      aria-pressed={state?.active === true}
      data-pressed={state?.active === true ? "" : undefined}
      disabled={blocked}
      onMouseDown={(event) => {
        onMouseDown?.(event);

        // Keep the text selection while the pointer opens the form.
        if (event.button === 0 && !blocked) {
          event.preventDefault();
        }
      }}
      render={<Popover.Trigger />}
      type="button"
    />
  );
};

interface EditorLinkPopupProps extends Popover.Popup.Props {
  side?: Popover.Positioner.Props["side"];
  align?: Popover.Positioner.Props["align"];
  sideOffset?: Popover.Positioner.Props["sideOffset"];
  positionerClassName?: string;
}

/**
 * The form's popup. Inside the selection toolbar it portals into the toolbar, so the toolbar
 * stays open while the form has focus.
 */
const EditorLinkPopup = ({
  side = "bottom",
  align = "start",
  sideOffset = 8,
  positionerClassName,
  ...props
}: EditorLinkPopupProps) => {
  const toolbar = use(EditorSelectionToolbarContext);
  const form = useLinkForm("Editor.LinkPopup");

  return (
    <Popover.Portal container={toolbar ?? undefined}>
      <Popover.Positioner
        align={align}
        className={positionerClassName}
        side={side}
        sideOffset={sideOffset}
      >
        <Popover.Popup
          finalFocus={false}
          initialFocus={form?.meta.input}
          {...props}
        />
      </Popover.Positioner>
    </Popover.Portal>
  );
};

type EditorLinkFormProps = ComponentProps<"form">;

/** Applies the URL on submit. An unsupported URL keeps the form open and marks the input. */
const EditorLinkForm = ({ onSubmit, ...props }: EditorLinkFormProps) => {
  const form = useLinkForm("Editor.LinkForm");

  return (
    <form
      {...props}
      noValidate
      onSubmit={(event) => {
        onSubmit?.(event);

        if (!event.defaultPrevented) {
          event.preventDefault();
          form?.actions.apply();
        }
      }}
    />
  );
};

type EditorLinkInputProps = Omit<Input.Props, "value" | "defaultValue">;

/** The URL field, prefilled with the existing link. */
const EditorLinkInput = ({ onValueChange, ...props }: EditorLinkInputProps) => {
  const form = useLinkForm("Editor.LinkInput");

  return (
    <Input
      autoCapitalize="off"
      autoComplete="url"
      inputMode="url"
      spellCheck={false}
      {...props}
      aria-invalid={form?.state.invalid === true ? true : undefined}
      data-invalid={form?.state.invalid === true ? "" : undefined}
      onValueChange={(value, details) => {
        onValueChange?.(value, details);
        form?.actions.setHref(value);
      }}
      ref={form?.meta.input}
      value={form?.state.href ?? ""}
    />
  );
};

type EditorLinkRemoveProps = ComponentProps<"button">;

/** Removes the link and keeps its text. Renders only when the target contains a link. */
const EditorLinkRemove = ({ onClick, ...props }: EditorLinkRemoveProps) => {
  const form = useLinkForm("Editor.LinkRemove");

  return form?.state.target.linked === true ? (
    <button
      {...props}
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          form.actions.remove();
        }
      }}
      type="button"
    />
  ) : null;
};

export {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
};

export type {
  EditorLinkFormProps,
  EditorLinkInputProps,
  EditorLinkPopupProps,
  EditorLinkProps,
  EditorLinkRemoveProps,
  EditorLinkTriggerProps,
};
