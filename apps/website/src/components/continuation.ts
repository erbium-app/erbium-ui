import type { RouterHistory } from "@tanstack/react-router";
import { useEffect, useState } from "react";

/*
 * Sending the first prompt continues into its chat: the composer travels from the middle of the
 * new-chat page to its dock. `styles.css` animates the view transition of this type.
 */
const composerTransition = { types: ["composer"] };

interface Continuation {
  chatId: string;
  prompt: string;
}

// Held in memory for one mount. Reload, Back and the chat list open the chat afresh.
let pending: Continuation | null = null;

const continueChat = (continuation: Continuation) => {
  pending = continuation;
};

/** The prompt this mount of the chat carries on from, or `null` when it opens afresh. */
const useContinuation = (chatId: string) => {
  // oxlint-disable-next-line react/hook-use-state -- read once as the chat mounts; nothing sets it.
  const [prompt] = useState(() =>
    pending?.chatId === chatId ? pending.prompt : null
  );

  // Any chat that mounts ends the continuation, so a superseded one never plays later.
  useEffect(() => {
    pending = null;
  }, []);

  return prompt;
};

/** Reports whether the reader is still on the history entry they are on now. */
const watchPlace = (history: RouterHistory) => {
  const { __TSR_key: key } = history.location.state;

  return () => history.location.state.__TSR_key === key;
};

export { composerTransition, continueChat, useContinuation, watchPlace };
