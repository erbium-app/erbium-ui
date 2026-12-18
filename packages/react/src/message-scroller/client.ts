import {
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerRoot,
  MessageScrollerViewport,
} from "./parts";

/**
 * A chat transcript's scroller. `Root` owns it, `Viewport` scrolls, `Content` is the log and
 * `Item` a row; `Button` scrolls to either end. It follows streamed replies while the reader is at
 * the end, holds a new turn near the top while its reply grows, keeps the reader's place when
 * content above changes, and restores a saved position. Router-agnostic: a router hands it the
 * position to restore.
 */
export const MessageScroller = {
  Button: MessageScrollerButton,
  Content: MessageScrollerContent,
  Item: MessageScrollerItem,
  Root: MessageScrollerRoot,
  Viewport: MessageScrollerViewport,
};

export {
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "./parts";
