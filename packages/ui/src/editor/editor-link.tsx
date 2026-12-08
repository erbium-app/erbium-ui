import { Editor } from "@erbium-ui/react/editor";
import type {
  EditorLinkFormProps,
  EditorLinkInputProps,
  EditorLinkPopupProps,
  EditorLinkRemoveProps,
  EditorLinkTriggerProps,
} from "@erbium-ui/react/editor";
import type { ComponentProps } from "react";

import { buttonVariants } from "../classes/button";
import { inputClassName } from "../classes/input";
import { Button } from "../components/button";
import { Icon } from "../components/icon";
import { cn } from "../lib/utils";
import { editorCommandClassName } from "./editor";

const EditorLink = Editor.Link;

const linkIcon = <Icon name="link-01" />;
const removeIcon = <Icon name="trash" />;

/** The toolbar button for the link form, pressed inside a link. */
const EditorLinkTrigger = ({
  className,
  children = linkIcon,
  ...props
}: EditorLinkTriggerProps) => (
  <Editor.LinkTrigger
    data-slot="editor-link-trigger"
    className={cn(editorCommandClassName, className)}
    {...props}
  >
    {children}
  </Editor.LinkTrigger>
);

const EditorLinkPopup = ({ className, ...props }: EditorLinkPopupProps) => (
  <Editor.LinkPopup
    data-slot="editor-link-popup"
    positionerClassName="isolate z-50"
    className={cn(
      "flex w-80 max-w-(--available-width) origin-(--transform-origin) rounded-lg surface-overlay p-1 text-popover-foreground outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
      className
    )}
    {...props}
  />
);

const EditorLinkForm = ({ className, ...props }: EditorLinkFormProps) => (
  <Editor.LinkForm
    data-slot="editor-link-form"
    className={cn("flex w-full items-center gap-tight", className)}
    {...props}
  />
);

const EditorLinkInput = ({ className, ...props }: EditorLinkInputProps) => (
  <Editor.LinkInput
    data-slot="editor-link-input"
    className={cn(inputClassName, "flex-1", className)}
    {...props}
  />
);

/** Submits the form. */
const EditorLinkApply = (props: ComponentProps<typeof Button>) => (
  <Button data-slot="editor-link-apply" size="sm" type="submit" {...props} />
);

/** Removes the link and keeps its text. Renders only for an existing link. */
const EditorLinkRemove = ({
  className,
  children = removeIcon,
  ...props
}: EditorLinkRemoveProps) => (
  <Editor.LinkRemove
    data-slot="editor-link-remove"
    className={cn(
      buttonVariants({ size: "icon-sm", variant: "ghost" }),
      className
    )}
    {...props}
  >
    {children}
  </Editor.LinkRemove>
);

export {
  EditorLink,
  EditorLinkApply,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
};
