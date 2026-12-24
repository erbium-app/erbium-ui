import type * as React from "react";
import { ScrollView } from "react-native";

interface ScrollListProps {
  children?: React.ReactNode;
  className?: string | undefined;
}

/** The scrolling rows of a menu or select. It shrinks to the room the popup has. */
const ScrollList = ({ children, className }: ScrollListProps) => (
  <ScrollView
    bounces={false}
    className="shrink grow-0"
    contentContainerClassName={className ?? "gap-joined p-1"}
    keyboardShouldPersistTaps="handled"
  >
    {children}
  </ScrollView>
);

export { ScrollList };
