import {
  Cascader as CascaderPrimitive,
  CascaderContext,
  useCascaderLevel,
  useCascaderPopup,
} from "@erbium-ui/react-native/cascader";
import type {
  CascaderNode as CascaderPrimitiveNode,
  CascaderRootProps,
  CascaderRow,
  CascaderSearchProps as CascaderSearchPrimitiveProps,
  CascaderTriggerProps as CascaderTriggerPrimitiveProps,
  CascaderValueProps as CascaderValuePrimitiveProps,
} from "@erbium-ui/react-native/cascader";
import type * as React from "react";
import { View } from "react-native";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import { buttonIconClassNames } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Icon } from "./icon";
import {
  PickerDrawer,
  pickerRowClassName,
  PickerScroll,
  PickerSearch,
  searchInputClassName,
} from "./picker-drawer";
import type { PickerDrawerProps } from "./picker-drawer";
import { Text } from "./text";

/** One option. A node with `children` opens a level; a node without is a leaf. */
interface CascaderNode extends CascaderPrimitiveNode {
  children?: readonly CascaderNode[];
  /** A second line under the label. */
  description?: string;
  /** What stands before the label. */
  icon?: React.ReactNode;
}

/** Picks from a tree of options, one level at a time. */
const Cascader = <TMultiple extends boolean = false>(
  props: CascaderRootProps<CascaderNode, TMultiple>
) => <CascaderPrimitive.Root<CascaderNode, TMultiple> {...props} />;

/** The field. It shows the value, and a press opens the options. */
const CascaderTrigger = ({
  children,
  className,
  ...props
}: Styled<CascaderTriggerPrimitiveProps>) => (
  <CascaderPrimitive.Trigger
    hitSlop={hitSlopFor(32)}
    {...props}
    {...scoped(
      cn(
        "control-size w-full flex-row items-center gap-related rounded-lg surface-field text-field text-foreground data-disabled:opacity-50",
        useJoinedClassName(),
        className
      ),
      <>
        {children}
        <Icon className="text-muted-foreground" name="chevron-down" />
      </>,
      buttonIconClassNames.default
    )}
  />
);

type CascaderValueProps = Omit<CascaderValuePrimitiveProps, "className"> & {
  className?: string | undefined;
};

/** The path of the chosen leaf, or the names of several. */
const CascaderValue = ({ className, ...props }: CascaderValueProps) => (
  <CascaderPrimitive.Value
    ellipsizeMode="head"
    numberOfLines={1}
    {...props}
    className={({ placeholder }) =>
      cn(
        "shrink grow text-field",
        placeholder ? "text-muted-foreground" : "text-foreground",
        className
      )
    }
  />
);

type CascaderContentProps = Omit<PickerDrawerProps, "open" | "setOpen">;

/** The drawer every level opens in. Name it with a `DrawerTitle` or an `aria-label`. */
const CascaderContent = ({ contexts = [], ...props }: CascaderContentProps) => {
  const { open, setOpen } = useCascaderPopup();

  return (
    <PickerDrawer
      {...props}
      contexts={[CascaderContext, ...contexts]}
      open={open}
      setOpen={setOpen}
    />
  );
};

interface CascaderBackProps {
  /** What screen readers call the button. @default "Back" */
  label?: string | undefined;
}

const CascaderBackButton = ({ label }: CascaderBackProps) => (
  <CascaderPrimitive.Back
    label={label}
    render={
      <Button className="-ms-1.5" size="icon-xs" variant="ghost">
        <Icon className="rtl:-scale-x-100" name="chevron-left" />
      </Button>
    }
  />
);

interface CascaderSearchProps extends Styled<CascaderSearchPrimitiveProps> {
  /** What screen readers call the button to the level above. @default "Back" */
  backLabel?: string | undefined;
}

/** Searches the open level and all below it. Inside a level it leads with a way back. */
const CascaderSearch = ({
  backLabel,
  className,
  ...props
}: CascaderSearchProps) => {
  const { depth, node } = useCascaderLevel();

  return (
    <PickerSearch
      startContent={
        depth > 0 ? <CascaderBackButton label={backLabel} /> : undefined
      }
    >
      {(ref) => (
        <CascaderPrimitive.Search
          aria-label="Search"
          cursorColorClassName="accent-foreground"
          placeholderTextColorClassName="accent-muted-foreground"
          ref={ref}
          selectionColorClassName="accent-selection"
          {...props}
          className={cn(searchInputClassName, className)}
          placeholder={node?.label ?? props.placeholder ?? "Search…"}
        />
      )}
    </PickerSearch>
  );
};

/** The open level's name and a way back, for a cascader without a search. */
const CascaderLevelHeader = ({ label }: CascaderBackProps) =>
  useCascaderLevel().depth === 0 ? null : (
    <View className="min-h-11 shrink-0 flex-row items-center gap-related px-panel">
      <CascaderBackButton label={label} />
      <CascaderPrimitive.LevelLabel className="shrink text-control text-popover-foreground" />
    </View>
  );

const CascaderEmpty = ({
  children = "No results found.",
  className,
}: {
  children?: React.ReactNode;
  className?: string | undefined;
}) => (
  <CascaderPrimitive.Empty
    className={cn(
      "px-panel py-6 text-center text-control text-muted-foreground",
      className
    )}
  >
    {children}
  </CascaderPrimitive.Empty>
);

const CascaderItem = ({
  children,
  row,
}: {
  children: React.ReactNode;
  row: CascaderRow;
}) => {
  const isBranch = row.kind === "branch";

  const content = scoped(
    cn(pickerRowClassName, "py-1.5 text-popover-foreground"),
    children,
    buttonIconClassNames.default
  );

  return (
    <CascaderPrimitive.Item
      className={({ selected }) =>
        cn(content.className, selected && !isBranch && "bg-accent-pressed")
      }
      row={row}
    >
      <View className="shrink grow gap-joined">
        <View className="flex-row items-center gap-related">
          {content.children}
        </View>
        <CascaderPrimitive.ItemTrail className="text-metadata text-muted-foreground" />
      </View>
      <CascaderPrimitive.ItemCount className="text-control-sm text-muted-foreground" />
      {isBranch ? (
        <Icon
          className="size-control-icon text-muted-foreground rtl:-scale-x-100"
          name="chevron-right"
        />
      ) : (
        <CascaderPrimitive.ItemIndicator>
          <Icon
            className="size-control-icon text-popover-foreground"
            name="check"
          />
        </CascaderPrimitive.ItemIndicator>
      )}
    </CascaderPrimitive.Item>
  );
};

const CascaderNodeContent = ({ node }: { node: CascaderNode }) => (
  <>
    {node.icon}
    <View className="shrink">
      <Text className="text-control-sm text-popover-foreground">
        {node.label}
      </Text>
      {node.description === undefined ? null : (
        <Text className="text-metadata text-muted-foreground">
          {node.description}
        </Text>
      )}
    </View>
  </>
);

interface CascaderListProps {
  /** Renders the content of a row. By default the node's icon, label and description. */
  children?: ((node: CascaderNode) => React.ReactNode) | undefined;
  className?: string | undefined;
}

/** The options of the open level, or every match below it. */
const CascaderList = ({ children, className }: CascaderListProps) => (
  <PickerScroll>
    <CascaderPrimitive.List className={cn("gap-joined", className)}>
      {(row) => (
        <CascaderItem key={row.node.value} row={row}>
          {children?.(row.node) ?? <CascaderNodeContent node={row.node} />}
        </CascaderItem>
      )}
    </CascaderPrimitive.List>
  </PickerScroll>
);

/** Empties the value. It shows while there is one. */
const CascaderClear = ({
  children = "Clear selection",
  className,
  ...props
}: Omit<ButtonProps, "onPress">) => (
  <CascaderPrimitive.Clear
    render={
      <Button
        size="sm"
        variant="ghost"
        {...props}
        className={cn("m-1.5 self-start text-muted-foreground", className)}
      >
        <Icon name="x" />
        {children}
      </Button>
    }
  />
);

export {
  Cascader,
  CascaderClear,
  CascaderContent,
  CascaderEmpty,
  CascaderLevelHeader,
  CascaderList,
  CascaderSearch,
  CascaderTrigger,
  CascaderValue,
};

export type {
  CascaderContentProps,
  CascaderListProps,
  CascaderNode,
  CascaderSearchProps,
  CascaderValueProps,
};
