import {
  countSelectedBelow,
  createCascaderIndex,
  createMatch,
  getLevelOf,
  getLevelRows,
  getPathTo,
} from "@erbium/core/cascader";
import type { CascaderNode, CascaderTreeNode } from "@erbium/core/cascader";
import * as React from "react";

import { includesText } from "#combobox/core";
import { useFieldControl } from "#field/index";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledOpen } from "#internal/popup";
import type { PopupChangeDetails, PopupRootProps } from "#internal/popup";
import { useControlledState } from "#internal/use-controlled-state";

import {
  Back,
  CascaderContext,
  Clear,
  Empty,
  Item,
  ItemCount,
  ItemIndicator,
  ItemTrail,
  LevelLabel,
  List,
  Search,
  Trigger,
  Value,
} from "./parts";
import type { CascaderContextValue } from "./parts";

/** The value of one leaf or `null`, or a list with `multiple`. */
type CascaderRootValue<TMultiple extends boolean> = TMultiple extends true
  ? readonly string[]
  : string | null;

type CascaderChangeDetails = PopupChangeDetails;

type CascaderValueChangeDetails = ChangeDetails<"clear-press" | "item-press">;

type CascaderLevelChangeDetails = ChangeDetails<
  "back-press" | "branch-press" | "open"
>;

interface CascaderRootProps<
  TNode extends CascaderNode,
  TMultiple extends boolean = false,
> extends PopupRootProps {
  /** The open level when the primitive holds it, as branch values from the top. */
  defaultLevel?: readonly string[] | undefined;
  defaultValue?: CascaderRootValue<TMultiple> | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Decides whether an option matches the search. By default its label or a keyword has to. */
  filter?: ((node: TNode, query: string) => boolean) | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  /** The option tree. */
  items: readonly TNode[];
  /** The open level, as branch values from the top. */
  level?: readonly string[] | undefined;
  /** Lets several leaves be chosen, and keeps the options open. @default false */
  multiple?: TMultiple | undefined;
  onLevelChange?:
    | ((level: readonly string[], details: CascaderLevelChangeDetails) => void)
    | undefined;
  onValueChange?:
    | ((
        value: CascaderRootValue<TMultiple>,
        details: CascaderValueChangeDetails
      ) => void)
    | undefined;
  /** Opens at the level of the chosen leaf. @default true */
  revealSelected?: boolean | undefined;
  value?: CascaderRootValue<TMultiple> | undefined;
}

const toList = (
  value: readonly string[] | string | null
): readonly string[] => {
  if (value === null) {
    return [];
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the value is one text or a list of them, which `multiple` decides in its type.
  return typeof value === "string" ? [value] : value;
};

/** Holds the value, the open level and the search. Renders no element. */
// oxlint-disable-next-line complexity -- the defaults of its props count as branches.
const Root = <
  TNode extends CascaderTreeNode<TNode>,
  TMultiple extends boolean = false,
>({
  children,
  defaultLevel = [],
  defaultValue,
  disabled = false,
  filter,
  invalid = false,
  items,
  level: levelProp,
  multiple,
  onLevelChange,
  onOpenChange,
  onValueChange,
  revealSelected = true,
  value,
  ...options
}: CascaderRootProps<TNode, TMultiple>) => {
  const field = useFieldControl();
  const isMultiple = multiple === true;
  const index = React.useMemo(() => createCascaderIndex(items), [items]);
  const [query, setQuery] = React.useState("");

  const [selected, setSelected] = useControlledState<
    readonly string[],
    CascaderValueChangeDetails["reason"]
  >({
    defaultValue: toList(defaultValue ?? null),
    onChange: (next, details) => {
      onValueChange?.(
        // SAFETY: `multiple` decides the shape of the value, here and in its type.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as above.
        (isMultiple ? next : (next[0] ?? null)) as CascaderRootValue<TMultiple>,
        details
      );
    },
    value: value === undefined ? undefined : toList(value),
  });

  const [level, setLevel] = useControlledState<
    readonly string[],
    CascaderLevelChangeDetails["reason"]
  >({
    defaultValue: () =>
      options.defaultOpen === true && revealSelected && !isMultiple
        ? getLevelOf(index, selected[0])
        : defaultLevel,
    onChange: onLevelChange,
    value: levelProp,
  });

  const openLevel = (
    next: readonly string[],
    reason: CascaderLevelChangeDetails["reason"],
    event?: Parameters<typeof setLevel>[2]
  ) => {
    if (setLevel(next, reason, event)) {
      setQuery("");
    }
  };

  const popup = useControlledOpen({
    ...options,
    onOpenChange: (open, details) => {
      // Android's back button first leaves the level, as it would leave a screen.
      if (!open && details.reason === "back-button" && level.length > 0) {
        details.cancel();
        openLevel(level.slice(0, -1), "back-press");

        return;
      }

      onOpenChange?.(open, details);

      if (open && !details.isCanceled) {
        openLevel(
          revealSelected && !isMultiple ? getLevelOf(index, selected[0]) : [],
          "open"
        );
      }
    },
  });

  const levelNode = index.get(level.at(-1) ?? "")?.node ?? null;

  const context: CascaderContextValue = {
    back: (event) => {
      openLevel(level.slice(0, -1), "back-press", event);
    },
    clear: (event) => {
      setSelected([], "clear-press", event);
    },
    disabled: disabled || field.state.disabled,
    invalid: invalid || field.state.invalid,
    multiple: isMultiple,
    parentNode: index.get(level.at(-2) ?? "")?.node ?? null,
    paths: selected.flatMap((leaf) => {
      const path = index.get(leaf)?.path;

      return path === undefined ? [] : [path];
    }),
    press: ({ kind, node }, event) => {
      if (kind === "branch") {
        // A match can be deeper than the open level, so its whole path opens.
        openLevel(getPathTo(index, node.value), "branch-press", event);
      } else if (isMultiple) {
        setSelected(
          selected.includes(node.value)
            ? selected.filter((leaf) => leaf !== node.value)
            : [...selected, node.value],
          "item-press",
          event
        );
      } else if (
        selected[0] === node.value ||
        setSelected([node.value], "item-press", event)
      ) {
        popup.setOpen(false, "item-press", event);
      }
    },
    rows: getLevelRows(
      levelNode === null ? items : (levelNode.children ?? []),
      query.trim(),
      filter ?? createMatch(includesText)
    ),
    selectedCounts: countSelectedBelow(index, selected),
    level,
    levelNode,
    popup,
    query,
    selected,
    setQuery,
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the value, the level and the search live here, so a render here is a change for every part.
    <CascaderContext.Provider value={context}>
      {children}
    </CascaderContext.Provider>
  );
};

/**
 * Picks from a tree, one level at a time. The options open in a surface of your choice, such as a
 * `Drawer` that takes `open` from `useCascaderPopup`.
 */
const Cascader = {
  Back,
  Clear,
  Empty,
  Item,
  ItemCount,
  ItemIndicator,
  ItemTrail,
  LevelLabel,
  List,
  Root,
  Search,
  Trigger,
  Value,
};

export { Cascader };

export { CascaderContext, useCascaderLevel, useCascaderPopup } from "./parts";

export type { CascaderNode, CascaderRow } from "@erbium/core/cascader";

export type {
  CascaderChangeDetails,
  CascaderLevelChangeDetails,
  CascaderRootProps,
  CascaderRootValue,
  CascaderValueChangeDetails,
};

export type {
  CascaderBackProps,
  CascaderItemProps,
  CascaderItemState,
  CascaderListProps,
  CascaderSearchProps,
  CascaderTriggerProps,
  CascaderTriggerState,
  CascaderValueProps,
} from "./parts";
