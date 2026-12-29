import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type * as React from "react";

import { cn } from "#lib/utils";

/*
 * Rows that belong to the row above them, joined to it by a line that bends into each one. A line
 * runs on past a row only while another shows after it, which CSS decides, so rows can hide, as a
 * search hides them, or arrive in any order without anything counting them.
 *
 * Two custom properties place it: `--sub-item-line` is how far in the line runs, under the middle
 * of the parent's icon, and `--sub-item-indent` is where a row's content starts. The defaults fit
 * the rows of menus and command palettes.
 */

/**
 * The rows under a parent row. Place it right after the parent, and name it after the parent with
 * `aria-label` or `aria-labelledby`. It is a `div` unless `render` says otherwise, such as `<ul />`.
 */
const SubItems = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) =>
  useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "flex flex-col gap-joined [--sub-item-indent:1.875rem] [--sub-item-line:0.8125rem] [[data-sub-item]>&]:mt-(--space-joined)",
          className
        ),
        role: "group",
      },
      props
    ),
    state: { slot: "sub-items" },
    render,
  });

/**
 * The line into one row: down from the row above, then a bend that ends beside the row's first
 * line. `SubItem` draws it; place it yourself only in a row that cannot be a `SubItem`, which then
 * needs `position: relative` and a `data-sub-item` attribute.
 */
const SubItemConnector = ({
  className,
  ...props
}: Omit<React.ComponentProps<"svg">, "children">) => (
  <svg
    aria-hidden="true"
    data-slot="sub-item-connector"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeWidth={1.25}
    // Solid strokes under one opacity, so the line and the bend never add up where they meet. The
    // box starts at the row above, across the gap, and clips the bend's long upward stroke there.
    // Menu and command rows give an icon's size to every svg without a `size-*` class, which would
    // crop the line, so it has one, and its height and width then override it.
    className={cn(
      "pointer-events-none absolute inset-s-[calc(var(--sub-item-line)-0.625px)] -top-(--space-joined) size-full h-[calc(100%+var(--space-joined))] w-3 text-foreground opacity-20 rtl:-scale-x-100",
      className
    )}
    {...props}
  >
    <line
      x1="0.625"
      x2="0.625"
      y1="0"
      y2="100%"
      className="hidden [[data-sub-item]:has(~[data-sub-item]:not([hidden],[inert]))>svg>&]:block"
    />
    <path
      d="M.625-400V-9.5Q.625-5.7 3.9-3.8L10.5 0"
      className="translate-y-[calc(var(--row-height,var(--control-height))/2+var(--space-joined))]"
    />
  </svg>
);

// Spread rather than written into a props literal, where a hyphenated key would not type. It isn't a
// `data-slot`, which stays the row's own when `render` makes the row a sub-item.
const subItemAttributes = { "data-sub-item": "" };

/**
 * One row under a parent, with the line that leads to it. Wrap a row in it, along with that row's
 * own `SubItems`, or make a row one with `render`, such as `render={<CommandItem />}`, so its hover
 * fill spans the line too.
 */
const SubItem = ({
  className,
  children,
  render,
  ...props
}: useRender.ComponentProps<"div">) =>
  useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        ...subItemAttributes,
        className: cn("relative ps-(--sub-item-indent)", className),
        children: (
          <>
            <SubItemConnector />
            {children}
          </>
        ),
      },
      props
    ),
    render,
  });

export { SubItem, SubItemConnector, SubItems };
