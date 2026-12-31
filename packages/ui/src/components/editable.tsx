import { Editable as EditablePrimitive } from "@erbium-ui/react/editable";
import type { EditableRootProps } from "@erbium-ui/react/editable";
import * as React from "react";

import { LabelEditingContext } from "#lib/label-editing";
import { cn } from "#lib/utils";

/*
 * Erbium's Editable on the @erbium-ui/react editable primitive, which owns the draft, commits and
 * cancels, keys, blur and focus return. The design is one inline box: the input lies over the
 * preview, which keeps the box's size, and shows the value while not editing.
 */

type EditableProps = Omit<
  EditableRootProps,
  | "activationMode"
  | "className"
  | "onCancel"
  | "onEditingChange"
  | "onSubmit"
  | "onValueChange"
  | "render"
  | "submitMode"
> & {
  className?: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onCancel?: () => void;
  onEditingChange?: (editing: boolean) => void;
  /** What on the text starts editing. @default "click" */
  triggerMode?: "click" | "doubleClick";
};

const Editable = ({
  triggerMode = "click",
  className,
  ...props
}: EditableProps) => (
  <EditablePrimitive.Root
    {...props}
    activationMode={triggerMode === "doubleClick" ? "dblclick" : "click"}
    data-slot="editable"
    render={<span />}
    className={cn(
      "relative inline-grid max-w-full min-w-[2ch] align-middle text-field",
      className
    )}
  />
);

type EditablePreviewProps = Omit<
  React.ComponentProps<typeof EditablePrimitive.Preview>,
  "className"
> & {
  className?: string;
};

const EditablePreview = ({ className, ...props }: EditablePreviewProps) => (
  <EditablePrimitive.Preview
    data-slot="editable-preview"
    className={cn(
      "block w-full min-w-0 truncate border-0 bg-transparent p-0 text-start text-editable text-inherit outline-none not-data-readonly:not-data-disabled:cursor-text disabled:cursor-default data-empty:text-muted-foreground",
      "opacity-0",
      className
    )}
    {...props}
  />
);

type EditableInputProps = Omit<
  React.ComponentProps<typeof EditablePrimitive.Input>,
  "className"
> & {
  className?: string;
};

const EditableInput = ({ className, ...props }: EditableInputProps) => (
  <EditablePrimitive.Input
    type="text"
    data-slot="editable-input"
    className={cn(
      "absolute inset-0 block editable-size min-w-0 rounded-none border-0 bg-transparent p-0 text-start text-editable text-inherit outline-none not-data-editing:pointer-events-none placeholder:text-muted-foreground",
      className
    )}
    {...props}
  />
);

/*
 * The name of a thing people own, such as a chat, a tab or a report. The parts above build other
 * inline editors; this one is whole, so that every surface renames alike.
 */

/**
 * Lets a menu, or anything else around an `EditableLabel`, start editing it. It renders no element.
 * Put the label and the menu with its `MenuRenameItem` inside.
 */
const EditableLabelGroup = ({
  disabled = false,
  children,
}: {
  /** Turns off `MenuRenameItem`, such as while the label does not show. */
  disabled?: boolean;
  children: React.ReactNode;
}) => {
  const [editing, setEditing] = React.useState(false);

  const context = React.useMemo(
    () => ({ disabled, editing, setEditing }),
    [disabled, editing]
  );

  return <LabelEditingContext value={context}>{children}</LabelEditingContext>;
};

interface EditableLabelProps extends Pick<
  EditableRootProps,
  "finalFocus" | "maxLength"
> {
  /** The name now. */
  value: string;
  /**
   * Called with the new name, trimmed, on Enter or when focus leaves. An empty or unchanged name
   * renames nothing. Without it the label is plain text, for a reader who may not rename.
   */
  onRename?: ((name: string) => void) | undefined;
  /** Names the field, such as "Report name". @default "Name" */
  label?: string;
  /** What on the text starts editing. A menu always can. @default "click" */
  triggerMode?: EditableProps["triggerMode"];
  className?: string;
}

/**
 * A name that is edited where it stands. It takes the text style of what it is in, so it goes inside
 * any title: a `CardTitle`, an `ItemTitle`, a `BreadcrumbPage` or a heading. It fills the width it is
 * given, for a longer name. Not inside a link or a button, which can't hold a field.
 */
const EditableLabel = ({
  value,
  onRename,
  label = "Name",
  triggerMode,
  className,
  ...props
}: EditableLabelProps) => {
  const group = React.use(LabelEditingContext);

  if (onRename === undefined) {
    return (
      <span
        data-slot="editable-label"
        className={cn("block min-w-0 truncate", className)}
      >
        {value}
      </span>
    );
  }

  return (
    <Editable
      value={value}
      editing={group?.editing}
      onEditingChange={group?.setEditing}
      onSubmit={(draft) => {
        const name = draft.trim();

        if (name !== "" && name !== value) {
          onRename(name);
        }
      }}
      triggerMode={triggerMode}
      className={cn("grid w-full min-w-0 text-editable", className)}
      {...props}
    >
      <EditablePreview className="rounded-sm opacity-100 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring data-editing:opacity-0" />
      <EditableInput
        aria-label={label}
        autoComplete="off"
        className="cursor-text select-text not-data-editing:hidden"
        // The menu around it is not the text's: the browser's has paste and spelling.
        onContextMenu={(event) => {
          event.stopPropagation();
        }}
        onTouchStart={(event) => {
          event.stopPropagation();
        }}
      />
    </Editable>
  );
};

export {
  Editable,
  EditableInput,
  EditableLabel,
  EditableLabelGroup,
  EditablePreview,
};

export type { EditableLabelProps, EditableProps };
