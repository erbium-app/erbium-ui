import * as React from "react";

import { highlightWords } from "#lib/search-highlight";
import { searchWords } from "#lib/search-match";

interface SearchHighlightOptions {
  /**
   * The elements whose text was searched, such as a list's rows. Text outside them, such as a
   * group's label, is left alone. Defaults to options and menu items.
   */
  within?: string;
  /** Highlights the query as a whole, for a filter that looks for it that way. */
  phrase?: boolean;
}

const rowSelector = '[role="option"], [role^="menuitem"]';

/**
 * Highlights what was typed in the rows it found. Pass the ref it returns to the element around
 * the rows.
 */
export const useSearchHighlight = (
  query: string,
  { within = rowSelector, phrase = false }: SearchHighlightOptions = {}
) =>
  React.useCallback(
    (container: Element | null) => {
      const whole = query.trim();
      const words = phrase && whole !== "" ? [whole] : searchWords(query);

      return container ? highlightWords(container, words, within) : undefined;
    },
    [phrase, query, within]
  );

export type { SearchHighlightOptions };
