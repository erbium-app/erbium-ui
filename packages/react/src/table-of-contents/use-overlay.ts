import * as React from "react";

import type { TableOfContentsNavigationDetails } from "./parts";
import { useTableOfContents } from "./parts";

/**
 * Wires a table of contents inside a Base UI popover, dialog or drawer, so choosing an entry
 * closes the overlay first and then jumps. An open overlay locks page scrolling and returns focus
 * to its trigger, which would undo a jump made before it closes.
 */
export const useTableOfContentsOverlay = () => {
  const { navigate } = useTableOfContents();
  const [open, setOpen] = React.useState(false);

  const pending = React.useRef<{ id: string; instant: boolean } | null>(null);
  const frame = React.useRef(0);

  React.useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
    },
    []
  );

  return {
    /** Pass to each `Link` or `Trigger` in the overlay. */
    onNavigate: (id: string, details: TableOfContentsNavigationDetails) => {
      details.cancel();
      pending.current = { id, instant: details.instant };
      setOpen(false);
    },
    /** Spread on the overlay's popup. */
    popupProps: { finalFocus: () => pending.current === null },
    /** Spread on the overlay's root. */
    rootProps: {
      onOpenChange: (next: boolean) => {
        pending.current = null;
        setOpen(next);
      },
      onOpenChangeComplete: (next: boolean) => {
        if (next || !pending.current) {
          return;
        }

        const { id, instant } = pending.current;

        // The overlay unmounts and releases its scroll lock before the next frame.
        frame.current = requestAnimationFrame(() => {
          pending.current = null;
          navigate(id, { instant });
        });
      },
      open,
    },
  };
};
