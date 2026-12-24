import { Field as FieldPrimitive } from "@erbium-ui/react-native/field";
import { Input as InputPrimitive } from "@erbium-ui/react-native/input";
import type { InputProps } from "@erbium-ui/react-native/input";
import { Radio, RadioGroup } from "@erbium-ui/react-native/radio-group";
import { Select as SelectPrimitive } from "@erbium-ui/react-native/select";
import { Slider as SliderPrimitive } from "@erbium-ui/react-native/slider";
import * as React from "react";
import { Image, Pressable, View } from "react-native";
import type { ImageSourcePropType, PressableProps } from "react-native";

import { RotatingChevron } from "#components/rotating-chevron";
import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible";
import { Icon } from "./icon";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";
import { SelectContent } from "./select";
import { Separator } from "./separator";
import { Switch as StyledSwitch } from "./switch";
import { Text as StyledText } from "./text";

/*
 * Compact settings rows: a label at the start and a control at the end, on one raised surface. The
 * whole row is the control's touch area where the control allows it.
 */

const rowClassName =
  "control-size w-full flex-row items-center rounded-lg surface-control text-control-sm text-foreground data-disabled:opacity-50";

const labelClassName = "shrink-0 text-control text-muted-foreground";
const rowHitSlop = hitSlopFor(32);

interface CommonProps {
  className?: string | undefined;
  disabled?: boolean | undefined;
  label: string;
}

interface Option {
  label: string;
  value: string;
}

const Group = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("w-full gap-related", className)} />
);

interface SectionProps {
  children?: React.ReactNode;
  className?: string | undefined;
  /** @default true */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  open?: boolean | undefined;
  title: string;
}

/** Rows under a heading that folds them away. */
const Section = ({
  children,
  className,
  defaultOpen = true,
  onOpenChange,
  open: controlled,
  title,
}: SectionProps) => {
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;

  return (
    <Collapsible
      className={cn("w-full", className)}
      onOpenChange={(next) => {
        setOwn(next);
        onOpenChange?.(next);
      }}
      open={open}
    >
      <Separator className="mb-2" />
      <CollapsibleTrigger
        className="min-h-control w-full flex-row items-center justify-between text-control text-muted-foreground active:opacity-60"
        hitSlop={rowHitSlop}
      >
        {title}
        <RotatingChevron className="size-4" open={open} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Group className="py-2">{children}</Group>
      </CollapsibleContent>
    </Collapsible>
  );
};

const RowContext = React.createContext<string | null>(null);

/** The label of the row around it, for a control composed inside one. */
const useControlRow = (part: string) => {
  const label = React.useContext(RowContext);

  if (label === null) {
    throw new Error(`<${part}> must be inside <Control.Row>.`);
  }

  return label;
};

interface RowProps extends BoxProps {
  label: string;
}

/** A labelled row. Compose anything after the label. */
const Row = ({ children, className, label, ...props }: RowProps) => (
  <RowContext.Provider value={label}>
    <Box {...props} className={cn(rowClassName, className)}>
      <StyledText className={labelClassName} numberOfLines={1}>
        {label}
      </StyledText>
      {children}
    </Box>
  </RowContext.Provider>
);

interface SegmentsProps {
  className?: string | undefined;
  defaultValue?: string | undefined;
  disabled?: boolean | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  options: readonly Option[];
  value?: string | undefined;
}

/** A few choices side by side, named by their row. */
const Segments = ({
  className,
  onValueChange,
  options,
  ...props
}: SegmentsProps) => (
  <SegmentedControl
    aria-label={useControlRow("Control.Segments")}
    className={cn(
      "ms-auto min-h-0 shrink self-stretch rounded-md p-0.5",
      className
    )}
    indicatorClassName="rounded-sm"
    render={
      <RadioGroup
        {...props}
        onValueChange={(value) => onValueChange?.(value)}
      />
    }
  >
    {options.map(({ label, value }) => (
      <SegmentedControlItem
        aria-label={label}
        className="min-h-0 min-w-9 rounded-sm px-2"
        hitSlop={rowHitSlop}
        key={value}
        render={<Radio.Root value={value} />}
      >
        <StyledText numberOfLines={1}>{label}</StyledText>
      </SegmentedControlItem>
    ))}
  </SegmentedControl>
);

interface ChoiceProps extends CommonProps, Omit<SegmentsProps, "className"> {}

const segmentedRowClassName = "py-0.5 pe-0.5";

const Segmented = ({
  className,
  disabled = false,
  label,
  ...props
}: ChoiceProps) => (
  <Row
    className={cn(segmentedRowClassName, className)}
    data-disabled={disabled}
    label={label}
  >
    <Segments className="max-w-[65%]" disabled={disabled} {...props} />
  </Row>
);

interface CheckedProps extends CommonProps {
  checked?: boolean | undefined;
  /** @default false */
  defaultChecked?: boolean | undefined;
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

const onOff: readonly Option[] = [
  { label: "Off", value: "off" },
  { label: "On", value: "on" },
];

const toOnOff = (checked: boolean) => (checked ? "on" : "off");

/** An Off/On pair of segments. */
const Toggle = ({
  checked,
  defaultChecked = false,
  onCheckedChange,
  ...props
}: CheckedProps) => (
  <Segmented
    {...props}
    defaultValue={toOnOff(defaultChecked)}
    onValueChange={(value) => onCheckedChange?.(value === "on")}
    options={onOff}
    value={checked === undefined ? undefined : toOnOff(checked)}
  />
);

const Switch = ({
  checked,
  className,
  defaultChecked,
  disabled = false,
  label,
  onCheckedChange,
}: CheckedProps) => (
  <Row className={className} data-disabled={disabled} label={label}>
    <StyledSwitch
      aria-label={label}
      checked={checked}
      // The row fades as one.
      className="ms-auto data-disabled:opacity-100"
      defaultChecked={defaultChecked}
      disabled={disabled}
      onCheckedChange={(next) => onCheckedChange?.(next)}
    />
  </Row>
);

interface TextProps
  extends
    CommonProps,
    Omit<InputProps, "children" | "className" | "disabled"> {}

const valueClassName = "ms-auto flex-1 text-end text-field text-foreground";

const Text = ({
  className,
  disabled = false,
  label,
  multiline = false,
  ...props
}: TextProps) => (
  <FieldPrimitive.Root
    className={cn(rowClassName, multiline && "items-start", className)}
    disabled={disabled}
  >
    <FieldPrimitive.Label className={labelClassName} numberOfLines={1}>
      {label}
    </FieldPrimitive.Label>
    <InputPrimitive
      cursorColorClassName="accent-foreground"
      multiline={multiline}
      placeholderTextColorClassName="accent-muted-foreground"
      selectionColorClassName="accent-selection"
      {...props}
      className={cn(valueClassName, multiline && "max-h-40 min-h-5")}
    />
  </FieldPrimitive.Root>
);

type TextareaProps = Omit<TextProps, "multiline">;

const Textarea = (props: TextareaProps) => <Text {...props} multiline />;

interface NumberProps extends CommonProps {
  defaultValue?: number | undefined;
  formatValue?: ((value: number) => string) | undefined;
  /** @default 100 */
  max?: number | undefined;
  /** @default 0 */
  min?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  onValueCommitted?: ((value: number) => void) | undefined;
  /** @default 1 */
  step?: number | undefined;
  value?: number | undefined;
}

/** A number the whole row is a slider for. */
const ControlNumber = ({
  className,
  defaultValue,
  disabled = false,
  formatValue = String,
  label,
  max = 100,
  min = 0,
  onValueChange,
  onValueCommitted,
  step = 1,
  value,
}: NumberProps) => (
  <SliderPrimitive.Root
    className={cn(
      "min-h-control w-full overflow-hidden rounded-lg surface-control data-disabled:opacity-50",
      className
    )}
    defaultValue={defaultValue ?? min}
    disabled={disabled}
    max={max}
    min={min}
    onValueChange={(next) => onValueChange?.(next)}
    onValueCommitted={onValueCommitted}
    step={step}
    value={value}
  >
    <SliderPrimitive.Control className="min-h-control flex-1 justify-center">
      <SliderPrimitive.Track className="absolute inset-0">
        <SliderPrimitive.Indicator className="h-full bg-value-fill" />
        <SliderPrimitive.Thumb className="top-1.5 bottom-1.5 w-1 rounded-full bg-foreground/50" />
      </SliderPrimitive.Track>
      <View
        className="flex-row items-center justify-between px-control-inset"
        pointerEvents="none"
      >
        <SliderPrimitive.Label className={labelClassName} numberOfLines={1}>
          {label}
        </SliderPrimitive.Label>
        <SliderPrimitive.Value className="font-mono text-control text-foreground tabular-nums">
          {(_, [current]) => formatValue(current ?? min)}
        </SliderPrimitive.Value>
      </View>
    </SliderPrimitive.Control>
  </SliderPrimitive.Root>
);

interface SelectOption extends Option {
  image?: ImageSourcePropType | undefined;
}

const OptionImage = ({ source }: { source: ImageSourcePropType }) => (
  <Image accessible={false} className="size-5 rounded-sm" source={source} />
);

interface SelectProps extends CommonProps {
  defaultValue?: string | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  options: readonly SelectOption[];
  placeholder?: string | undefined;
  value?: string | undefined;
}

/** A row that opens a list. */
const Select = ({
  className,
  defaultValue,
  disabled = false,
  label,
  onValueChange,
  options,
  placeholder,
  value: controlled,
}: SelectProps) => {
  const [own, setOwn] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const value = controlled ?? own;
  const image = options.find((option) => option.value === value)?.image;

  return (
    <SelectPrimitive.Root
      disabled={disabled}
      items={options}
      onOpenChange={setOpen}
      onValueChange={(next) => {
        if (next !== null) {
          setOwn(next);
          onValueChange?.(next);
        }
      }}
      open={open}
      value={value ?? null}
    >
      <SelectPrimitive.Trigger
        aria-label={label}
        hitSlop={rowHitSlop}
        {...scoped(
          cn(rowClassName, className),
          <>
            <StyledText className={labelClassName} numberOfLines={1}>
              {label}
            </StyledText>
            <View className="ms-auto shrink flex-row items-center gap-related">
              {image === undefined ? null : <OptionImage source={image} />}
              <SelectPrimitive.Value
                className="shrink text-control-sm text-foreground"
                numberOfLines={1}
                placeholder={placeholder}
              />
              <RotatingChevron
                className="size-3.5 text-muted-foreground"
                open={open}
              />
            </View>
          </>
        )}
      />
      <SelectContent align="end">
        {options.map((option) => (
          <SelectPrimitive.Item
            className={({ selected }) =>
              cn(
                "row-size flex-row items-center gap-related rounded-md px-2 active:bg-accent",
                selected && "bg-accent-pressed"
              )
            }
            key={option.value}
            value={option.value}
          >
            {option.image === undefined ? null : (
              <OptionImage source={option.image} />
            )}
            <SelectPrimitive.ItemText className="shrink grow text-control-sm text-popover-foreground">
              {option.label}
            </SelectPrimitive.ItemText>
            <SelectPrimitive.ItemIndicator>
              <Icon className="size-control-icon" name="check" />
            </SelectPrimitive.ItemIndicator>
          </SelectPrimitive.Item>
        ))}
      </SelectContent>
    </SelectPrimitive.Root>
  );
};

type ImageOption = SelectOption & { image: ImageSourcePropType };

interface ImageSelectProps extends Omit<SelectProps, "options"> {
  options: readonly ImageOption[];
}

/** A row that opens a list of pictures. */
const ImageSelect = (props: ImageSelectProps) => <Select {...props} />;

interface ActionProps extends Omit<Styled<PressableProps>, "children"> {
  label: string;
}

/** A row that runs an action. */
const Action = ({
  className,
  disabled = false,
  label,
  ...props
}: ActionProps) => (
  <Pressable
    aria-disabled={disabled}
    data-disabled={disabled}
    disabled={disabled}
    hitSlop={rowHitSlop}
    role="button"
    {...props}
    {...scoped(cn(rowClassName, "justify-center", className), label)}
  />
);

interface ImageUploadProps extends Omit<Styled<PressableProps>, "children"> {
  label: string;
  /** The current picture. */
  source?: ImageSourcePropType | undefined;
}

/** A row for a picture. Open the app's own image picker in `onPress`. */
const ImageUpload = ({
  className,
  disabled = false,
  label,
  source,
  ...props
}: ImageUploadProps) => (
  <Pressable
    aria-label={label}
    data-disabled={disabled}
    disabled={disabled}
    hitSlop={rowHitSlop}
    role="button"
    {...props}
    {...scoped(
      cn(rowClassName, className),
      <>
        <StyledText className={labelClassName} numberOfLines={1}>
          {label}
        </StyledText>
        <View className="ms-auto">
          {source === undefined ? (
            <Icon className="size-4 text-muted-foreground" name="image-plus" />
          ) : (
            <OptionImage source={source} />
          )}
        </View>
      </>
    )}
  />
);

const Control = {
  Number: ControlNumber,
  Action,
  Group,
  ImageSelect,
  ImageUpload,
  Row,
  Section,
  Segmented,
  Segments,
  Select,
  Switch,
  Text,
  Textarea,
  Toggle,
};

export { Control };

export type {
  ActionProps,
  CheckedProps,
  ChoiceProps,
  ImageOption,
  ImageSelectProps,
  ImageUploadProps,
  NumberProps,
  RowProps,
  SectionProps,
  SelectProps,
  TextareaProps,
  TextProps,
};
