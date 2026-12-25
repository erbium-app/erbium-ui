import { Editable as EditablePrimitive } from "@erbium-ui/react-native/editable";
import type {
  EditableInputProps as EditableInputPrimitiveProps,
  EditablePreviewProps as EditablePreviewPrimitiveProps,
  EditableRootProps,
} from "@erbium-ui/react-native/editable";

import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Text } from "./text";

type EditableProps = Styled<EditableRootProps>;

/** Text that becomes an input in place, without a surface of its own. */
const Editable = ({ className, ...props }: EditableProps) => (
  <EditablePrimitive.Root
    {...props}
    className={cn("max-w-full shrink", className)}
  />
);

interface EditablePreviewProps extends Omit<
  EditablePreviewPrimitiveProps,
  "children" | "className"
> {
  /** Styles the text. Give `EditableInput` the same classes. */
  className?: string | undefined;
}

/** The value, or the placeholder. A press edits it. */
const EditablePreview = ({ className, ...props }: EditablePreviewProps) => (
  <EditablePrimitive.Preview hitSlop={hitSlopFor(24)} {...props}>
    {(text, { disabled, empty }) => (
      <Text
        className={cn(
          "text-field",
          empty && "text-muted-foreground",
          disabled && "opacity-50",
          className
        )}
        numberOfLines={1}
      >
        {text}
      </Text>
    )}
  </EditablePrimitive.Preview>
);

type EditableInputProps = Styled<EditableInputPrimitiveProps>;

/** Name it with `aria-label`: what the text is, such as "Project name". */
const EditableInput = ({ className, ...props }: EditableInputProps) => (
  <EditablePrimitive.Input
    cursorColorClassName="accent-foreground"
    placeholderTextColorClassName="accent-muted-foreground"
    selectionColorClassName="accent-selection"
    {...props}
    className={cn("py-0 ps-0 pe-0 text-field text-foreground", className)}
  />
);

export { Editable, EditableInput, EditablePreview };

export type { EditableInputProps, EditablePreviewProps, EditableProps };
