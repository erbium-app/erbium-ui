import * as React from "react";

/*
 * React Native has no `:first-child` or `:has()`, so the few layouts that depend on what a part
 * holds look at its direct children.
 */

const nameOf = (type: React.ReactElement["type"]) =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a component is a function or a tag name, and only its type tells which.
  typeof type === "function" ? type.name : null;

/**
 * Fast Refresh gives an edited component a new identity, while elements made before the edit keep
 * the old one. In development the name then stands in, so a layout holds until the next reload.
 */
const isRefreshed = (
  type: React.ReactElement["type"],
  part: React.ElementType
) => __DEV__ && nameOf(type) !== null && nameOf(type) === nameOf(part);

const isPart = (
  child: React.ReactNode,
  part: React.ElementType
): child is React.ReactElement =>
  React.isValidElement(child) &&
  (child.type === part || isRefreshed(child.type, part));

/** Takes a component's direct children of one kind out of the rest. */
const splitChildren = (children: React.ReactNode, part: React.ElementType) => {
  const all = React.Children.toArray(children);

  return {
    parts: all.filter((child) => isPart(child, part)),
    rest: all.filter((child) => !isPart(child, part)),
  };
};

/** Whether the first and the last direct child are of one kind. */
const endsWith = (children: React.ReactNode, part: React.ElementType) => {
  const all = React.Children.toArray(children);

  return { first: isPart(all[0], part), last: isPart(all.at(-1), part) };
};

/** Renders something around each direct child, or between them, keeping the children's keys. */
const mapChildren = (
  children: React.ReactNode,
  render: (
    child: React.ReactNode,
    index: number,
    count: number
  ) => React.ReactNode
) => {
  const all = React.Children.toArray(children);

  return all.map((child, index) =>
    React.createElement(
      React.Fragment,
      // `toArray` gives every element a key. Plain text has none, nor any state to mix up.
      {
        key: React.isValidElement(child) ? child.key : `text-${String(index)}`,
      },
      render(child, index, all.length)
    )
  );
};

export { endsWith, mapChildren, splitChildren };
