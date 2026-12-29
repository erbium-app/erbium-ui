import { Field as FieldPrimitive } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import * as React from "react";

import { textareaClassName } from "#classes/textarea";
import { useNormalizedProps } from "#lib/normalize-input";
import type { NormalizationProps } from "#lib/normalize-input";
import { cn } from "#lib/utils";

/**
 * Base UI has no textarea part: `Field.Control` is the primitive, rendered as a
 * `<textarea>`. The value, disabled, name and id props go to the control so the
 * surrounding `Field` tracks `filled`, `dirty`, `touched` and `disabled`; the
 * rest merge onto the element.
 */
const Textarea = ({
  className,
  ref,
  onValueChange,
  ...props
}: React.ComponentProps<"textarea"> &
  NormalizationProps &
  Pick<FieldPrimitive.Control.Props, "onValueChange">) => {
  const normalized = useNormalizedProps<HTMLTextAreaElement, typeof props>(
    props
  );

  return (
    <FieldPrimitive.Control
      ref={ref}
      onValueChange={onValueChange}
      value={props.value}
      defaultValue={props.defaultValue}
      disabled={props.disabled}
      id={props.id}
      name={props.name}
      render={(defaultProps: React.ComponentProps<"textarea">) => (
        <textarea
          data-slot="textarea"
          className={cn(textareaClassName, className)}
          {...mergeProps(defaultProps, normalized)}
        />
      )}
    />
  );
};

export { Textarea };
