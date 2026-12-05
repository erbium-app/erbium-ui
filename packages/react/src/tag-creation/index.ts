/**
 * Tags typed into a multiple combobox. `useTagCreation` turns typed and pasted text into tags at
 * the delimiters, checks each one, and announces what changed; the combobox keeps the chips,
 * their keyboard, suggestions, and the form value. The core splits and checks text on a server.
 */
export { useTagCreation } from "./use-tag-creation";

export type {
  TagAnnouncement,
  TagBlurBehavior,
  TagChangeDetails,
  TagChangeReason,
  TagInputProps,
  TagRootProps,
  UseTagCreationOptions,
  UseTagCreationReturn,
} from "./use-tag-creation";

export * from "./core";
