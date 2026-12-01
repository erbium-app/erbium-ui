import {
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Select,
} from "@erbium/ui/components/select";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  size: "default" | "sm";
  disabled: boolean;
  placeholder: string;
  side: Exclude<
    NonNullable<ComponentProps<typeof SelectContent>["side"]>,
    "inline-start" | "inline-end"
  >;
  align: "start" | "center" | "end";
}

export const defaultProps = {
  align: "start",
  disabled: false,
  placeholder: "Select a fruit",
  side: "bottom",
  size: "default",
} satisfies PlaygroundProps;

export default function SelectPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <Select>
      <SelectTrigger size={args.size} disabled={args.disabled} className="w-48">
        <SelectValue placeholder={args.placeholder} />
      </SelectTrigger>
      <SelectContent side={args.side} align={args.align}>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
      </SelectContent>
    </Select>
  );
}
