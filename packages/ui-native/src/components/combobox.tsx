import {
  Combobox as ComboboxPrimitive,
  ComboboxContext,
  useComboboxItems,
  useComboboxPopup,
  useComboboxValue,
} from "@erbium-ui/react-native/combobox";
import type {
  ComboboxChipProps as ComboboxChipPrimitiveProps,
  ComboboxClearProps,
  ComboboxEmptyProps,
  ComboboxGroupLabelProps,
  ComboboxGroupProps,
  ComboboxInputProps as ComboboxInputPrimitiveProps,
  ComboboxItemProps as ComboboxItemPrimitiveProps,
  ComboboxItemValue,
  ComboboxListProps as ComboboxListPrimitiveProps,
  ComboboxStatusProps,
  ComboboxTriggerProps as ComboboxTriggerPrimitiveProps,
  ComboboxValueProps as ComboboxValuePrimitiveProps,
} from "@erbium-ui/react-native/combobox";
import { useFieldControl } from "@erbium-ui/react-native/field";
import { View } from "react-native";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import { buttonIconClassNames } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import { Chip, ChipRemove } from "./chip";
import type { ChipRemoveProps, ChipVariant } from "./chip";
import { Icon } from "./icon";
import {
  PickerDrawer,
  pickerRowClassName,
  PickerScroll,
  PickerSearch,
  searchInputClassName,
} from "./picker-drawer";
import type { PickerDrawerProps } from "./picker-drawer";
import { Separator } from "./separator";

const Combobox = ComboboxPrimitive.Root;
const ComboboxCollection = ComboboxPrimitive.Collection;

type ComboboxValueProps<TItem extends ComboboxItemValue> = Omit<
  ComboboxValuePrimitiveProps<TItem>,
  "className"
> & { className?: string | undefined };

const ComboboxValue = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  className,
  ...props
}: ComboboxValueProps<TItem>) => (
  <ComboboxPrimitive.Value<TItem>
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

const ComboboxClear = ({ children, ...props }: Styled<ComboboxClearProps>) => (
  <ComboboxPrimitive.Clear
    render={
      <Button aria-label="Clear" size="icon-xs" variant="ghost">
        {children ?? <Icon name="x" />}
      </Button>
    }
    {...props}
  />
);

interface ComboboxTriggerProps extends Styled<ComboboxTriggerPrimitiveProps> {
  /** Shows a button that empties the value, while there is one. @default false */
  showClear?: boolean | undefined;
}

/** The field. It shows the value, and a press opens the list. */
const ComboboxTrigger = ({
  children,
  className,
  showClear = false,
  ...props
}: ComboboxTriggerProps) => {
  const { state } = useFieldControl();
  const hasValue = useComboboxValue().length > 0;
  const joinedClassName = useJoinedClassName();

  return (
    <View className="w-full flex-row items-center">
      <ComboboxPrimitive.Trigger
        hitSlop={hitSlopFor(32)}
        {...props}
        {...scoped(
          cn(
            "control-size flex-1 flex-row items-center gap-related rounded-lg surface-field text-field text-foreground data-disabled:opacity-50",
            joinedClassName,
            className
          ),
          <>
            {children}
            {showClear && hasValue && !state.disabled ? (
              <View className="size-control-icon" />
            ) : (
              <Icon className="text-muted-foreground" name="chevron-down" />
            )}
          </>,
          buttonIconClassNames.default
        )}
      />
      {/* Beside the field rather than in it: a screen reader cannot reach a button in a button. */}
      {showClear ? (
        <View className="absolute inset-e-1">
          <ComboboxClear />
        </View>
      ) : null}
    </View>
  );
};

type ComboboxContentProps = Omit<PickerDrawerProps, "open" | "setOpen">;

/** The drawer with the search and the list. Name it with a `DrawerTitle` or an `aria-label`. */
const ComboboxContent = ({ contexts = [], ...props }: ComboboxContentProps) => {
  const { open, setOpen } = useComboboxPopup();

  return (
    <PickerDrawer
      {...props}
      contexts={[ComboboxContext, ...contexts]}
      open={open}
      setOpen={setOpen}
    />
  );
};

type ComboboxInputProps = Styled<ComboboxInputPrimitiveProps>;

/** The search field at the top of the list. */
const ComboboxInput = ({ className, ...props }: ComboboxInputProps) => (
  <PickerSearch>
    {(ref) => (
      <ComboboxPrimitive.Input
        aria-label="Search"
        cursorColorClassName="accent-foreground"
        placeholder="Search…"
        placeholderTextColorClassName="accent-muted-foreground"
        ref={ref}
        selectionColorClassName="accent-selection"
        {...props}
        className={cn(searchInputClassName, className)}
      />
    )}
  </PickerSearch>
);

type ComboboxListProps<TItem extends ComboboxItemValue> = Omit<
  ComboboxListPrimitiveProps<TItem>,
  "className"
> & { className?: string | undefined };

/** The options. Pass a function to render each match, or each group of matches. */
const ComboboxList = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  className,
  ...props
}: ComboboxListProps<TItem>) => (
  <PickerScroll>
    <ComboboxPrimitive.List<TItem>
      {...props}
      className={cn("gap-joined", className)}
    />
  </PickerScroll>
);

type ComboboxItemProps<TItem extends ComboboxItemValue> = Styled<
  ComboboxItemPrimitiveProps<TItem>
>;

const ComboboxItem = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  children,
  className,
  ...props
}: ComboboxItemProps<TItem>) => {
  const row = scoped(
    cn(pickerRowClassName, "text-popover-foreground", className),
    children,
    buttonIconClassNames.default
  );

  return (
    <ComboboxPrimitive.Item<TItem>
      {...props}
      className={({ highlighted, selected }) =>
        cn(
          row.className,
          highlighted && "bg-accent",
          selected && "bg-accent-pressed"
        )
      }
    >
      <View className="shrink grow flex-row items-center gap-related">
        {row.children}
      </View>
      <ComboboxPrimitive.ItemIndicator>
        <Icon
          className="size-control-icon text-popover-foreground"
          name="check"
        />
      </ComboboxPrimitive.ItemIndicator>
    </ComboboxPrimitive.Item>
  );
};

const ComboboxGroup = ({ className, ...props }: Styled<ComboboxGroupProps>) => (
  <ComboboxPrimitive.Group {...props} className={cn("gap-joined", className)} />
);

const ComboboxLabel = ({
  className,
  ...props
}: Styled<ComboboxGroupLabelProps>) => (
  <ComboboxPrimitive.GroupLabel
    {...props}
    className={cn(
      "px-3 pt-3 pb-1.5 text-control-sm text-muted-foreground",
      className
    )}
  />
);

const ComboboxEmpty = ({ className, ...props }: Styled<ComboboxEmptyProps>) => (
  <ComboboxPrimitive.Empty
    {...props}
    className={cn(
      "px-panel py-6 text-center text-control text-muted-foreground",
      className
    )}
  />
);

/** Says what a search that runs elsewhere is doing, such as "Searching…". */
const ComboboxStatus = ({
  className,
  ...props
}: Styled<ComboboxStatusProps>) => (
  <ComboboxPrimitive.Status
    {...props}
    className={cn(
      "px-panel py-2 text-control-sm text-muted-foreground",
      className
    )}
  />
);

const ComboboxSeparator = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("my-1", className)}>
    <Separator />
  </Box>
);

/** The field of a combobox with `multiple`: the chosen items, and a trigger that adds more. */
const ComboboxChips = ({ className, ...props }: BoxProps) => {
  const { state } = useFieldControl();

  return (
    <Box
      data-disabled={state.disabled}
      data-invalid={state.invalid}
      {...props}
      className={cn(
        "min-h-control w-full flex-row flex-wrap items-center gap-tight rounded-lg surface-field px-1 py-1 text-field data-disabled:opacity-50",
        className
      )}
    />
  );
};

interface ComboboxChipProps<TItem extends ComboboxItemValue> extends Styled<
  ComboboxChipPrimitiveProps<TItem>
> {
  variant?: ChipVariant | undefined;
}

/** A chosen item. Compose a `ChipLabel` and a `ComboboxChipRemove` inside. */
const ComboboxChip = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  children,
  className,
  variant = "tag-gray",
  ...props
}: ComboboxChipProps<TItem>) => (
  <ComboboxPrimitive.Chip<TItem>
    {...props}
    render={
      <Chip className={className} size="sm" variant={variant}>
        {children}
      </Chip>
    }
  />
);

/** Lets the item of its chip go. */
const ComboboxChipRemove = (props: ChipRemoveProps) => (
  <ComboboxPrimitive.ChipRemove render={<ChipRemove {...props} />} />
);

/** The rest of the field, which opens the list. */
const ComboboxChipsTrigger = ({
  children,
  className,
  ...props
}: Styled<ComboboxTriggerPrimitiveProps>) => (
  <ComboboxPrimitive.Trigger
    hitSlop={hitSlopFor(24)}
    {...props}
    {...scoped(
      cn(
        "min-h-control-xs min-w-16 grow flex-row items-center px-1.5 text-field text-muted-foreground",
        className
      ),
      children
    )}
  />
);

export {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsTrigger,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxItems,
  useComboboxValue,
};

export type { ComboboxContentProps, ComboboxInputProps, ComboboxTriggerProps };
