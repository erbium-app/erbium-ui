import { Input } from "@base-ui/react/input";
import { Popover } from "@base-ui/react/popover";
import { Toolbar } from "@base-ui/react/toolbar";
import { useRender } from "@base-ui/react/use-render";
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
  Dispatch,
  MouseEvent,
  ReactNode,
  RefObject,
  SetStateAction,
  SubmitEvent,
} from "react";

import { dataFlag, missingContext } from "../../../internal/dom";
import { resolveStateProp } from "../../../internal/resolve";
import type { StateProp } from "../../../internal/resolve";
import { EditorBubbleMenuContext, useEditorInstance } from "../../context";
import {
  applyLink,
  canEditLink,
  getLinkTarget,
  mapLinkTarget,
  removeLink,
} from "./actions";
import type { LinkTarget } from "./actions";

// The open form. Parts read state and call actions; only Editor.Link knows how they work.
interface EditorLinkContextValue {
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

const EditorLinkContext = createContext<
  EditorLinkContextValue | null | undefined
>(undefined);

const useLinkContext = (part: string) => {
  const link = use(EditorLinkContext);

  return link === undefined ? missingContext(part, "<EditorLink.Root>") : link;
};

interface EditorLinkRootProps extends Pick<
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
const EditorLinkRoot = ({
  onOpenChange,
  onOpenChangeComplete,
  children,
}: EditorLinkRootProps) => {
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
    } satisfies EditorLinkContextValue;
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
      <EditorLinkContext value={form}>{children}</EditorLinkContext>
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

type EditorLinkPortalProps = Popover.Portal.Props;

/**
 * Portals the popup. Inside `EditorBubbleMenu.Root` it defaults to the menu's element, so the
 * menu stays open while the form has focus.
 */
const EditorLinkPortal = ({ container, ...props }: EditorLinkPortalProps) => {
  const bubbleMenu = use(EditorBubbleMenuContext);

  return (
    <Popover.Portal
      container={container ?? bubbleMenu ?? undefined}
      {...props}
    />
  );
};

type EditorLinkPositionerProps = Popover.Positioner.Props;

/** Positions the popup below the trigger, aligned to its start. */
const EditorLinkPositioner = ({
  side = "bottom",
  align = "start",
  sideOffset = 8,
  ...props
}: EditorLinkPositionerProps) => (
  <Popover.Positioner
    align={align}
    side={side}
    sideOffset={sideOffset}
    {...props}
  />
);

type EditorLinkPopupProps = Popover.Popup.Props;

/** The form's container. Focus starts in the URL field; closing focus is handled by the root. */
const EditorLinkPopup = (props: EditorLinkPopupProps) => {
  const link = useLinkContext("EditorLink.Popup");

  return (
    <Popover.Popup
      finalFocus={false}
      initialFocus={link?.meta.input}
      {...props}
    />
  );
};

interface EditorLinkFormState extends Record<string, unknown> {
  /** Whether the last submitted URL was rejected. */
  invalid: boolean;
}

interface EditorLinkFormProps extends Omit<
  useRender.ComponentProps<"form", EditorLinkFormState>,
  "className"
> {
  className?: StateProp<string | undefined, EditorLinkFormState>;
}

/** Applies the URL on submit. An unsupported URL keeps the form open and marks it invalid. */
const EditorLinkForm = ({
  className,
  render,
  onSubmit,
  ...props
}: EditorLinkFormProps) => {
  const link = useLinkContext("EditorLink.Form");
  const state: EditorLinkFormState = { invalid: link?.state.invalid === true };

  return useRender({
    render,
    state,
    defaultTagName: "form",
    props: {
      ...props,
      className: resolveStateProp(className, state),
      noValidate: true,
      onSubmit: (event: SubmitEvent<HTMLFormElement>) => {
        onSubmit?.(event);

        if (!event.defaultPrevented) {
          event.preventDefault();
          link?.actions.apply();
        }
      },
    },
  });
};

type EditorLinkInputProps = Omit<Input.Props, "value" | "defaultValue">;

/** The URL field, prefilled with the existing link. */
const EditorLinkInput = ({ onValueChange, ...props }: EditorLinkInputProps) => {
  const link = useLinkContext("EditorLink.Input");

  return (
    <Input
      autoCapitalize="off"
      autoComplete="url"
      inputMode="url"
      spellCheck={false}
      {...props}
      aria-invalid={link?.state.invalid === true ? true : undefined}
      data-invalid={dataFlag(link?.state.invalid === true)}
      onValueChange={(value, details) => {
        onValueChange?.(value, details);
        link?.actions.setHref(value);
      }}
      ref={link?.meta.input}
      value={link?.state.href ?? ""}
    />
  );
};

type EditorLinkRemoveProps = useRender.ComponentProps<"button">;

/** Removes the link and keeps its text. Renders only when the target contains a link. */
const EditorLinkRemove = ({
  render,
  onClick,
  ...props
}: EditorLinkRemoveProps) => {
  const link = useLinkContext("EditorLink.Remove");

  const element = useRender({
    render,
    defaultTagName: "button",
    props: {
      ...props,
      type: "button" as const,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          link?.actions.remove();
        }
      },
    },
  });

  return link?.state.target.linked === true ? element : null;
};

export {
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkPortal,
  EditorLinkPositioner,
  EditorLinkRemove,
  EditorLinkRoot,
  EditorLinkTrigger,
};

export type {
  EditorLinkFormProps,
  EditorLinkFormState,
  EditorLinkInputProps,
  EditorLinkPopupProps,
  EditorLinkPortalProps,
  EditorLinkPositionerProps,
  EditorLinkRemoveProps,
  EditorLinkRootProps,
  EditorLinkTriggerProps,
};
