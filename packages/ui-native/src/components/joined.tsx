import * as React from "react";

import { mapChildren } from "#lib/children";

type Orientation = "horizontal" | "vertical";

/** Where a control stands in a row that joins its controls into one shape. */
interface JoinedPlace {
  first: boolean;
  last: boolean;
  orientation: Orientation;
}

const JoinedContext = React.createContext<JoinedPlace | null>(null);

interface JoinedChildrenProps {
  children?: React.ReactNode;
  orientation: Orientation;
}

const Place = ({
  children,
  first,
  last,
  orientation,
}: React.PropsWithChildren<JoinedPlace>) => {
  const place = React.useMemo(
    () => ({ first, last, orientation }),
    [first, last, orientation]
  );

  return (
    <JoinedContext.Provider value={place}>{children}</JoinedContext.Provider>
  );
};

/** Tells each direct child its place in the row. */
const JoinedChildren = ({ children, orientation }: JoinedChildrenProps) =>
  mapChildren(children, (child, index, count) => (
    <Place
      first={index === 0}
      last={index === count - 1}
      orientation={orientation}
    >
      {child}
    </Place>
  ));

/** Squares the corners where the control meets its neighbours. */
const useJoinedClassName = () => {
  const place = React.useContext(JoinedContext);

  if (place === null) {
    return "";
  }

  const { first, last, orientation } = place;

  const before =
    orientation === "horizontal" ? "rounded-s-none" : "rounded-t-none";

  const after =
    orientation === "horizontal" ? "rounded-e-none" : "rounded-b-none";

  return [first ? "" : before, last ? "" : after].join(" ").trim();
};

export { JoinedChildren, JoinedContext, useJoinedClassName };
