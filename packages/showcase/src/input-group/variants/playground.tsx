import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroup,
} from "@erbium/ui/components/input-group";
import type { ComponentProps } from "react";

export const buttonVariantOptions = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "error",
  "link",
] as const satisfies readonly NonNullable<
  ComponentProps<typeof InputGroupButton>["variant"]
>[];

interface PlaygroundProps {
  align: NonNullable<ComponentProps<typeof InputGroupAddon>["align"]>;
  placeholder: string;
  buttonSize: NonNullable<ComponentProps<typeof InputGroupButton>["size"]>;
  buttonVariant: (typeof buttonVariantOptions)[number];
  className: string;
}

export const defaultProps = {
  align: "inline-start",
  buttonSize: "xs",
  buttonVariant: "ghost",
  className: "",
  placeholder: "Search",
} satisfies PlaygroundProps;

export default function InputGroupPlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <InputGroup className={`w-72 ${args.className}`}>
      <InputGroupAddon align={args.align}>
        <Icon name="search-01" aria-hidden="true" />
      </InputGroupAddon>
      <InputGroupInput placeholder={args.placeholder} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton size={args.buttonSize} variant={args.buttonVariant}>
          Go
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
