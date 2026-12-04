import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { resolveStateProp } from "../internal/resolve";
import type { StateProp } from "../internal/resolve";
import { isTruncated } from "./core";
import { noCleanup, observeTruncation } from "./observe";

interface TruncateRootState extends Record<string, unknown> {
  /** Whether the text runs past the element's box, so some of it is hidden. */
  truncated: boolean;
}

interface TruncateRootProps extends Omit<
  useRender.ComponentProps<"span", TruncateRootState>,
  "className"
> {
  className?: StateProp<string | undefined, TruncateRootState>;
  /** Called when the text starts or stops being cut off, as the box or the text changes. */
  onTruncatedChange?: ((truncated: boolean) => void) | undefined;
}

/** `white-space` values that keep text on one line. */
const SINGLE_LINE = new Set(["nowrap", "pre"]);

const measure = (element: Element) =>
  isTruncated({
    clientHeight: element.clientHeight,
    clientWidth: element.clientWidth,
    scrollHeight: element.scrollHeight,
    scrollWidth: element.scrollWidth,
    wraps: !SINGLE_LINE.has(getComputedStyle(element).whiteSpace),
  });

/**
 * Text that CSS cuts off: with `text-overflow: ellipsis`, a line clamp, or a mask. It renders
 * the whole text, so screen readers, find in page and copying get all of it, and it reports
 * whether CSS hid any of it as `data-truncated`, to show a fade or a tooltip only then.
 *
 * Give it the cutting CSS and a bounded width. It measures after every render, since its text,
 * class or style may have changed, and when its box resizes or a web font loads. On a server,
 * and until it measures, it is not truncated.
 */
const TruncateRoot = ({
  className,
  onTruncatedChange,
  render,
  ...props
}: TruncateRootProps) => {
  const [element, setElement] = React.useState<Element | null>(null);
  const [truncated, setTruncated] = React.useState(false);
  const measured = React.useRef(false);

  const update = React.useEffectEvent(() => {
    const next = element !== null && measure(element);

    if (next !== measured.current) {
      measured.current = next;
      setTruncated(next);
      onTruncatedChange?.(next);
    }
  });

  // Layout effects run before paint, so a fade never shows a frame late. A render can change
  // the text, so every render measures; reads in one commit share one layout.
  React.useLayoutEffect(() => {
    update();
  });

  React.useLayoutEffect(
    () =>
      element === null
        ? noCleanup
        : observeTruncation(element, () => {
            update();
          }),
    [element]
  );

  const state: TruncateRootState = { truncated };

  return useRender({
    defaultTagName: "span",
    props: { ...props, className: resolveStateProp(className, state) },
    ref: setElement,
    render,
    state,
  });
};

export { TruncateRoot };

export type { TruncateRootProps, TruncateRootState };
