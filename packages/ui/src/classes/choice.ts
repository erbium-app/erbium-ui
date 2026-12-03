/**
 * Choice controls (checkbox, radio, switch) are raised controls: off is the outline button's
 * surface-control, on is the selection fill. Hover, press, focus, and invalid come from the
 * surface, so these recipes carry no focus, invalid, or dark: classes of their own.
 *
 * Inside a focused field card the card draws focus, so the control keeps its resting rim:
 * the control edge, or the fill's own rim once checked.
 */
export const choiceInFocusedCardClassName =
  "group-has-focus-visible/field-card:not-aria-invalid:[--surface-rim:var(--surface-edge)] group-has-focus-visible/field-card:not-aria-invalid:data-checked:[--surface-rim:color-mix(in_srgb,var(--surface-face)_88%,var(--surface-dark-source))] group-has-focus-visible/field-card:not-aria-invalid:data-indeterminate:[--surface-rim:color-mix(in_srgb,var(--surface-face)_88%,var(--surface-dark-source))]";
