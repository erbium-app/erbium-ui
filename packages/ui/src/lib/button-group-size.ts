import type { VariantProps } from "class-variance-authority";
import { createContext } from "react";

import type { buttonVariants } from "../classes/button";

type ButtonGroupSize = VariantProps<typeof buttonVariants>["size"];

const ButtonGroupSizeContext = createContext<ButtonGroupSize>(undefined);

export { ButtonGroupSizeContext };

export type { ButtonGroupSize };
