import { EditorLink as EditorLinkPrimitive } from "@erbium-ui/react/editor";
import type {
  EditorLinkFormProps,
  EditorLinkInputProps,
  EditorLinkPopupProps as EditorLinkPrimitivePopupProps,
  EditorLinkPortalProps,
  EditorLinkPositionerProps,
  EditorLinkRemoveProps,
  EditorLinkRootProps,
  EditorLinkTriggerProps,
} from "@erbium-ui/react/editor";

import { buttonVariants } from "../classes/button";
import { editorToolbarButtonClassName } from "../classes/editor";
import { inputClassName } from "../classes/input";
import {
  popoverPopupClassName,
  popoverPositionerClassName,
} from "../classes/popover";
import { Icon } from "../components/icon";
import { cn } from "../lib/utils";

const linkIcon = <Icon name="link-01" />;
const removeIcon = <Icon name="trash" />;

const EditorLink = (props: EditorLinkRootProps) => (
  <EditorLinkPrimitive.Root {...props} />
);

/** The toolbar button for the link form, pressed inside a link. */
const EditorLinkTrigger = ({
  className,
  children = linkIcon,
  ...props
}: EditorLinkTriggerProps) => (
  <EditorLinkPrimitive.Trigger
    data-slot="editor-link-trigger"
    className={cn(editorToolbarButtonClassName, className)}
    {...props}
  >
    {children}
  </EditorLinkPrimitive.Trigger>
);

type EditorLinkPopupProps = EditorLinkPrimitivePopupProps &
  Pick<EditorLinkPositionerProps, "align" | "side" | "sideOffset"> &
  Pick<EditorLinkPortalProps, "container">;

/** The form's popup: portal, positioner, and popup in one part, styled like PopoverContent. */
const EditorLinkPopup = ({
  align,
  side,
  sideOffset,
  container,
  className,
  ...props
}: EditorLinkPopupProps) => (
  <EditorLinkPrimitive.Portal container={container}>
    <EditorLinkPrimitive.Positioner
      align={align}
      className={popoverPositionerClassName}
      side={side}
      sideOffset={sideOffset}
    >
      <EditorLinkPrimitive.Popup
        data-slot="editor-link-popup"
        className={cn(popoverPopupClassName, "w-80 flex-row p-1", className)}
        {...props}
      />
    </EditorLinkPrimitive.Positioner>
  </EditorLinkPrimitive.Portal>
);

const EditorLinkForm = ({ className, ...props }: EditorLinkFormProps) => (
  <EditorLinkPrimitive.Form
    data-slot="editor-link-form"
    className={cn("flex w-full items-center gap-tight", className)}
    {...props}
  />
);

const EditorLinkInput = ({ className, ...props }: EditorLinkInputProps) => (
  <EditorLinkPrimitive.Input
    data-slot="editor-link-input"
    className={cn(inputClassName, "flex-1", className)}
    {...props}
  />
);

/** Removes the link and keeps its text. Renders only for an existing link. */
const EditorLinkRemove = ({
  className,
  children = removeIcon,
  ...props
}: EditorLinkRemoveProps) => (
  <EditorLinkPrimitive.Remove
    data-slot="editor-link-remove"
    className={cn(
      buttonVariants({ size: "icon-sm", variant: "ghost" }),
      className
    )}
    {...props}
  >
    {children}
  </EditorLinkPrimitive.Remove>
);

export {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
};
