import { Part } from "#internal/part";
import type { ViewPartProps, StateValues } from "#internal/part";

interface SeparatorState extends StateValues {
  orientation: "horizontal" | "vertical";
}

interface SeparatorProps extends ViewPartProps<SeparatorState> {
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
}

/** A line between groups. Screen readers skip it: a phone's reads by element, not by region. */
const Separator = ({
  orientation = "horizontal",
  ...props
}: SeparatorProps) => (
  <Part
    as="view"
    own={{ accessible: false, role: "separator" }}
    props={props}
    state={{ orientation }}
  />
);

export { Separator };

export type { SeparatorProps, SeparatorState };
