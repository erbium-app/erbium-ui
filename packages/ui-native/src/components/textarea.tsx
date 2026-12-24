import { cn } from "#lib/utils";

import { Input } from "./input";
import type { InputProps } from "./input";

type TextareaProps = Omit<InputProps, "multiline" | "size">;

/** Several lines of text. It grows with what is typed. */
const Textarea = ({ className, ...props }: TextareaProps) => (
  <Input
    multiline
    textAlignVertical="top"
    {...props}
    className={cn("min-h-16 px-control-inset py-related", className)}
  />
);

export { Textarea };

export type { TextareaProps };
