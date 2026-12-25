import type { CascaderNode, CascaderRow } from "@erbium/core/cascader";
import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { useFieldControl } from "#field/index";
import { Input } from "#input/index";
import type { InputProps } from "#input/index";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import type { PopupContext, PopupState } from "#internal/popup";

/** What the parts share. The root's nodes may carry more, so parts read only what all have. */
interface CascaderContextValue {
  back: (event?: GestureResponderEvent) => void;
  clear: (event?: GestureResponderEvent) => void;
  disabled: boolean;
  invalid: boolean;
  /** Branch values from the top to the open level. */
  level: readonly string[];
  /** The branch whose children are on screen, or `null` at the top. */
  levelNode: CascaderNode | null;
  multiple: boolean;
  /** The branch above the open level, or `null` at or one below the top. */
  parentNode: CascaderNode | null;
  /** The path of each chosen leaf, root first. */
  paths: CascaderNode[][];
  popup: PopupContext;
  /** Picks a leaf or opens a branch. */
  press: (row: CascaderRow, event?: GestureResponderEvent) => void;
  query: string;
  rows: CascaderRow[];
  selected: readonly string[];
  /** How many chosen leaves are below each branch. */
  selectedCounts: ReadonlyMap<string, number>;
  setQuery: (query: string) => void;
}

const [Context, useCascader] =
  createPartContext<CascaderContextValue>("Cascader.Root");

const [ItemContext, useItem] = createPartContext<{
  row: CascaderRow;
  state: CascaderItemState;
}>("Cascader.Item");

interface CascaderTriggerState extends PopupState {
  disabled: boolean;
  invalid: boolean;
  placeholder: boolean;
}

interface CascaderItemState extends StateValues {
  /** Whether the row opens a level. */
  branch: boolean;
  disabled: boolean;
  /** Whether the leaf is chosen, or the branch holds a chosen leaf. */
  selected: boolean;
}

/** The chosen paths as text: a whole path, or the names of several leaves. */
const textOf = (paths: CascaderNode[][], multiple: boolean) =>
  multiple
    ? paths.map((path) => path.at(-1)?.label ?? "").join(", ")
    : (paths[0]?.map((node) => node.label).join(" / ") ?? "");

type CascaderTriggerProps = Omit<
  PressablePartProps<CascaderTriggerState>,
  "disabled"
>;

/** Shows the value and opens the options. */
const Trigger = (props: CascaderTriggerProps) => {
  const { disabled, invalid, multiple, paths, popup } =
    useCascader("Cascader.Trigger");

  const { open, setOpen, triggerRef } = popup;
  const text = textOf(paths, multiple);

  const field = useFieldControl(() => {
    if (!disabled) {
      setOpen(true, "trigger-press");
    }
  });

  return (
    <Part
      as="pressable"
      own={{
        ...field.props,
        "aria-expanded": open,
        accessibilityValue: text === "" ? undefined : { text },
        collapsable: false,
        onPress: (event: GestureResponderEvent) => {
          setOpen(!open, "trigger-press", event);
        },
        role: "combobox",
        disabled,
      }}
      ownRef={triggerRef}
      props={props}
      state={{ placeholder: paths.length === 0, disabled, invalid, open }}
    />
  );
};

interface CascaderValueProps extends Omit<
  TextPartProps<{ placeholder: boolean }>,
  "children"
> {
  /** Builds the text from the path of each chosen leaf, root first. */
  children?: ((paths: CascaderNode[][]) => React.ReactNode) | undefined;
  /** Shows while nothing is chosen. */
  placeholder?: React.ReactNode;
}

/** The choice as text. */
const Value = ({ children, placeholder, ...props }: CascaderValueProps) => {
  const { multiple, paths } = useCascader("Cascader.Value");
  const isEmpty = paths.length === 0;
  const content = children?.(paths) ?? textOf(paths, multiple);

  return (
    <Part
      as="text"
      props={{ ...props, children: isEmpty ? placeholder : content }}
      state={{ placeholder: isEmpty }}
    />
  );
};

type CascaderSearchProps = Omit<
  InputProps,
  "defaultValue" | "onValueChange" | "value"
>;

/** Finds options at any depth below the open level. */
const Search = (props: CascaderSearchProps) => {
  const { disabled, query, setQuery } = useCascader("Cascader.Search");

  return (
    <Input
      autoCapitalize="none"
      autoComplete="off"
      autoCorrect={false}
      disabled={disabled}
      returnKeyType="search"
      role="searchbox"
      {...props}
      onValueChange={setQuery}
      value={query}
    />
  );
};

interface CascaderBackProps extends PressablePartProps {
  /** What screen readers call the button. @default "Back" */
  label?: string | undefined;
}

/** Returns to the level above. Renders nothing at the top. */
const Back = ({ label = "Back", ...props }: CascaderBackProps) => {
  const { back, level, parentNode } = useCascader("Cascader.Back");

  return level.length === 0 ? null : (
    <Part
      as="pressable"
      own={{
        "aria-label":
          parentNode === null ? label : `${label}, ${parentNode.label}`,
        onPress: back,
        role: "button",
      }}
      props={props}
      state={{}}
    />
  );
};

/** Empties the value. Renders nothing while it is empty. */
const Clear = (props: PressablePartProps) => {
  const { clear, disabled, selected } = useCascader("Cascader.Clear");

  return selected.length === 0 ? null : (
    <Part
      as="pressable"
      own={{ onPress: clear, role: "button", disabled }}
      props={props}
      state={{}}
    />
  );
};

/** Shows when the search finds nothing. */
const Empty = (props: TextPartProps) =>
  useCascader("Cascader.Empty").rows.length === 0 ? (
    <Part as="text" own={{ "aria-live": "polite" }} props={props} state={{}} />
  ) : null;

/** The name of the open level. Renders nothing at the top. */
const LevelLabel = (props: Omit<TextPartProps, "children">) => {
  const { levelNode } = useCascader("Cascader.LevelLabel");

  return levelNode === null ? null : (
    <Part
      as="text"
      own={{ role: "heading" }}
      props={{ ...props, children: levelNode.label }}
      state={{}}
    />
  );
};

interface CascaderListProps extends Omit<ViewPartProps, "children"> {
  /** Renders one row: a `Cascader.Item` with the node's value as its `key`. */
  children: (row: CascaderRow) => React.ReactNode;
}

/** The options of the open level, or the matches below it. */
const List = ({ children, ...props }: CascaderListProps) => {
  const { rows } = useCascader("Cascader.List");

  return (
    <Part
      as="view"
      own={{ role: "listbox" }}
      props={{
        ...props,
        children: rows.map((row): React.ReactNode => children(row)),
      }}
      state={{}}
    />
  );
};

interface CascaderItemProps extends Omit<
  PressablePartProps<CascaderItemState>,
  "disabled"
> {
  row: CascaderRow;
}

/** A leaf to pick, or a branch that opens its level. */
const Item = ({ row, ...props }: CascaderItemProps) => {
  const {
    disabled: rootDisabled,
    press,
    selected,
    selectedCounts,
  } = useCascader("Cascader.Item");

  const { value } = row.node;
  const branch = row.kind === "branch";
  const disabled = rootDisabled || row.node.disabled === true;

  const isSelected = branch
    ? selectedCounts.has(value)
    : selected.includes(value);

  const context = React.useMemo(
    () => ({ row, state: { selected: isSelected, branch, disabled } }),
    [branch, disabled, isSelected, row]
  );

  return (
    <ItemContext.Provider value={context}>
      <Part
        as="pressable"
        own={{
          "aria-selected": branch ? undefined : isSelected,
          onPress: (event: GestureResponderEvent) => {
            press(row, event);
          },
          role: branch ? "button" : "option",
          disabled,
        }}
        props={props}
        state={context.state}
      />
    </ItemContext.Provider>
  );
};

/** Marks a chosen leaf. */
const ItemIndicator = (props: ViewPartProps<CascaderItemState>) => {
  const { state } = useItem("Cascader.ItemIndicator");

  return state.selected && !state.branch ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

/** The way from the open level to a match. Renders nothing for the level's own options. */
const ItemTrail = (props: Omit<TextPartProps, "children">) => {
  const { row } = useItem("Cascader.ItemTrail");

  return row.trail.length === 0 ? null : (
    <Part
      as="text"
      props={{
        ...props,
        children: row.trail.map((node) => node.label).join(" / "),
      }}
      state={{}}
    />
  );
};

/** How many leaves are chosen below a branch of a cascader with `multiple`. */
const ItemCount = (props: Omit<TextPartProps, "children">) => {
  const { multiple, selectedCounts } = useCascader("Cascader.ItemCount");
  const { row } = useItem("Cascader.ItemCount");
  const count = selectedCounts.get(row.node.value);

  return !multiple || count === undefined ? null : (
    <Part as="text" props={{ ...props, children: String(count) }} state={{}} />
  );
};

/** The popup's state, for the surface the options open in. */
const useCascaderPopup = () => {
  const { open, setOpen } = useCascader("useCascaderPopup").popup;

  return { open, setOpen };
};

/** The open level: its branch, or `null` at the top, and how deep it is. */
const useCascaderLevel = () => {
  const { level, levelNode } = useCascader("useCascaderLevel");

  return { depth: level.length, node: levelNode };
};

export {
  Back,
  Clear,
  Context as CascaderContext,
  Empty,
  Item,
  ItemCount,
  ItemIndicator,
  ItemTrail,
  LevelLabel,
  List,
  Search,
  Trigger,
  useCascaderLevel,
  useCascaderPopup,
  Value,
};

export type {
  CascaderBackProps,
  CascaderContextValue,
  CascaderItemProps,
  CascaderItemState,
  CascaderListProps,
  CascaderSearchProps,
  CascaderTriggerProps,
  CascaderTriggerState,
  CascaderValueProps,
};
