import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useEffect, useRef } from "react";
import * as ResizablePrimitive from "react-resizable-panels";

import { updateResizeGlow } from "../lib/resize-glow";
import { cn } from "../lib/utils";

const ResizablePanelGroup = ({
  className,
  ...props
}: ResizablePrimitive.GroupProps) => (
  <ResizablePrimitive.Group
    data-slot="resizable-panel-group"
    className={cn(
      "flex h-full w-full aria-[orientation=vertical]:flex-col",
      className
    )}
    {...props}
  />
);

const ResizablePanel = ({ ...props }: ResizablePrimitive.PanelProps) => (
  <ResizablePrimitive.Panel data-slot="resizable-panel" {...props} />
);

const ResizableHandle = ({
  withHandle,
  className,
  elementRef,
  ...props
}: ResizablePrimitive.SeparatorProps & {
  withHandle?: boolean;
}) => {
  const handleRef = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(elementRef, handleRef);

  useEffect(() => {
    const element = handleRef.current;

    // The panel library treats nearby pixels as part of the handle's hit area.
    const ownerDocument = element?.ownerDocument;

    const trackPointer = (event: PointerEvent) => {
      const state = element?.dataset.separator;

      const resizing = state === "hover" || state === "active";

      if (
        element &&
        event.isPrimary &&
        (resizing || event.target === element)
      ) {
        updateResizeGlow(element, event);
      }
    };

    ownerDocument?.addEventListener("pointermove", trackPointer);

    return () => {
      ownerDocument?.removeEventListener("pointermove", trackPointer);
    };
  }, []);

  return (
    <ResizablePrimitive.Separator
      data-slot="resizable-handle"
      elementRef={ref}
      className={cn(
        "resize-glow relative flex w-0.5 items-center justify-center after:absolute after:inset-0 focus-visible:outline-hidden focus-visible:[--surface-shadow-divider:var(--ring)] aria-[orientation=horizontal]:h-0.5 aria-[orientation=horizontal]:w-full data-[separator=active]:[--resize-glow-opacity:0.65] pointer-fine:data-[separator=hover]:[--resize-glow-opacity:0.4] [&[aria-orientation=horizontal]>div]:rotate-90",
        className
      )}
      {...props}
    >
      {withHandle === true && (
        <div className="z-10 flex h-6 w-1 shrink-0 rounded-lg bg-border" />
      )}
    </ResizablePrimitive.Separator>
  );
};

export { ResizableHandle, ResizablePanel, ResizablePanelGroup };
