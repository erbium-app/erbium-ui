import { createContext } from "react";

type BubbleKind = "filled" | "ghost";

interface MessageContextValue {
  align: "end" | "start";
  /** The bubble in the message, which its header and footer line up with. */
  bubble: BubbleKind | null;
  hasFooter: boolean;
  /** Called by the bubble while it is mounted. Returns its cleanup. */
  holdBubble: (kind: BubbleKind) => () => void;
  /** Called by a footer while it is mounted. Returns its cleanup. */
  holdFooter: () => () => void;
}

/*
 * React Native has no `:has()`, so the parts of a message that change its layout tell it so. They
 * do it before the first paint, and nothing moves on the screen.
 */
const MessageContext = createContext<MessageContextValue | null>(null);

export { MessageContext };

export type { BubbleKind, MessageContextValue };
