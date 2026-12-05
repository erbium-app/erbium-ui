import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";

import { inputClassName } from "../classes/input";
import { cn } from "../lib/utils";

const Input = ({ className, ...props }: React.ComponentProps<"input">) => (
  <InputPrimitive
    data-slot="input"
    className={cn(inputClassName, className)}
    {...props}
  />
);

export { Input };
