import { choiceInFocusedCardClassName } from "./choice";

/** A raised control like the checkbox (see `checkboxClassName`); on, it fills with the selection colour. */
export const radioClassName = `group/radio-group-item peer relative flex aspect-square size-choice shrink-0 rounded-full border surface-control transition-button duration-150 ease-out outline-none group-has-disabled/field:opacity-50 touch-target after:absolute not-pointer-coarse:after:-inset-x-3 not-pointer-coarse:after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-checked:surface-fill-selection motion-reduce:transition-none ${choiceInFocusedCardClassName}`;

/** The radio's dot, centred in `radioClassName` on the selection fill. */
export const radioDotClassName =
  "size-1.5 rounded-full bg-selection-foreground";
