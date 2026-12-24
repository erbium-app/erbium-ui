import { createContext } from "react";

import type { ButtonSize } from "#lib/button-variants";

/** The size a group gives the buttons inside it. */
const ButtonGroupContext = createContext<{
  size: ButtonSize | undefined;
} | null>(null);

export { ButtonGroupContext };
