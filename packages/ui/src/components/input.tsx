import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";

import { inputClassName } from "#classes/input";
import { useNormalizedProps } from "#lib/normalize-input";
import type { NormalizationProps } from "#lib/normalize-input";
import { cn } from "#lib/utils";

type InputProps = React.ComponentProps<"input"> &
  NormalizationProps &
  Pick<InputPrimitive.Props, "onValueChange">;

const Input = ({ className, ...props }: InputProps) => (
  <InputPrimitive
    data-slot="input"
    className={cn(inputClassName, className)}
    {...useNormalizedProps<HTMLInputElement, typeof props>(props)}
  />
);

/** Keep the last separator while editing so the next word can be typed. */
const slugify = (value: string) =>
  value
    .toLowerCase()
    .replaceAll(/[\s_]+/gu, "-")
    .replaceAll(/[^a-z0-9-]/gu, "")
    .replaceAll(/-+/gu, "-")
    .replace(/^-/u, "");

const slugInputProps = {
  autoCapitalize: "none",
  autoCorrect: "off",
  normalize: slugify,
  spellCheck: false,
};

const SlugInput = (props: InputProps) => (
  <Input {...slugInputProps} {...props} />
);

export { Input, SlugInput, slugify, slugInputProps };

export type { InputProps };
