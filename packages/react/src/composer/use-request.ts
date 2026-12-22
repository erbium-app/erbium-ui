import { useEffect, useRef, useState } from "react";

import { useComposerActions } from "./controls";

interface ComposerRequestOptions {
  /** How long after the last key a request may appear, in milliseconds. 1500 by default. */
  idle?: number;
}

/**
 * The request to show in place of the prompt, such as an approval or a question, or `null`. They
 * come one at a time and in order, and a new one waits until the reader stops typing, so that a
 * key meant for the draft never answers it. Render it instead of the input: the draft and its
 * history stay in the root, and get the focus back after the last answer.
 */
const useComposerRequest = <Request extends { id: string }>(
  requests: readonly Request[],
  { idle = 1500 }: ComposerRequestOptions = {}
): Request | null => {
  const { focus } = useComposerActions();
  const typedAt = useRef(Number.NEGATIVE_INFINITY);
  const [shownId, setShownId] = useState<string | null>(null);

  // After an answer the next one follows at once, without the input in between.
  const shown =
    shownId === null
      ? null
      : (requests.find(({ id }) => id === shownId) ?? requests[0] ?? null);

  const asking = shown !== null;
  const waitingId = asking ? null : (requests[0]?.id ?? null);

  if (shownId !== (shown?.id ?? null)) {
    setShownId(shown?.id ?? null);
  }

  // Every key counts, also the one that sends the draft and those typed elsewhere on the page.
  useEffect(() => {
    const onKeyDown = () => {
      typedAt.current = performance.now();
    };

    if (!asking) {
      document.addEventListener("keydown", onKeyDown, true);
    }

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [asking]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const show = () => {
      const rest = typedAt.current + idle - performance.now();

      if (rest > 0) {
        timer = setTimeout(show, rest);
      } else {
        setShownId(waitingId);
      }
    };

    if (waitingId !== null) {
      // Not in the same task, so a key already pressed is counted first.
      timer = setTimeout(show, 0);
    }

    return () => {
      clearTimeout(timer);
    };
  }, [waitingId, idle]);

  const asked = useRef(false);

  useEffect(() => {
    const { activeElement, body } = document;

    // Answering removes the focused button, which leaves the focus on the page.
    if (asked.current && !asking && activeElement === body) {
      focus();
    }

    asked.current = asking;
  });

  return shown;
};

export { useComposerRequest };

export type { ComposerRequestOptions };
