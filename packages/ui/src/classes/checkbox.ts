import { choiceInFocusedCardClassName } from "./choice";

export const checkboxClassName = `peer relative flex size-choice shrink-0 items-center justify-center rounded-lg border surface-control transition-button duration-150 ease-out outline-none group-has-disabled/field:opacity-50 touch-target after:absolute not-pointer-coarse:after:-inset-x-3 not-pointer-coarse:after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-checked:surface-fill-selection data-checked:text-selection-foreground data-indeterminate:surface-fill-selection data-indeterminate:text-selection-foreground motion-reduce:transition-none ${choiceInFocusedCardClassName}`;

/** The indicator inside `checkboxClassName`, which draws the check from its `data-checked`. */
export const checkboxIndicatorClassName =
  "group/check-indicator grid place-content-center text-current";
