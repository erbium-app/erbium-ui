import { addEventListener } from "@base-ui/utils/addEventListener";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { createContext, use, useEffect, useId, useRef } from "react";
import type { ComponentProps } from "react";

import { cn } from "#lib/utils";

const TitleContext = createContext<string | undefined>(undefined);

/**
 * Asks the reader to allow something an agent wants to do. It takes the focus itself when nothing
 * else has it, so no key answers it by accident, and Tab goes to its actions from there.
 */
const Approval = ({
  className,
  ref,
  onClickCapture,
  ...props
}: ComponentProps<"section">) => {
  const titleId = useId();
  const element = useRef<HTMLElement>(null);

  useEffect(() => {
    if (document.activeElement === document.body) {
      element.current?.focus({ preventScroll: true });
    }

    // A key held since before it appeared, such as one that answered the last request, repeats
    // without reaching the hotkeys here.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        event.stopPropagation();
      } else {
        stop();
      }
    };

    const stop = addEventListener(document, "keydown", onKeyDown, {
      capture: true,
    });

    return stop;
  }, []);

  return (
    <TitleContext value={titleId}>
      <section
        ref={useMergedRefs(ref, element)}
        data-slot="approval"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn("grid gap-group text-caption outline-none", className)}
        onClickCapture={(event) => {
          onClickCapture?.(event);

          // The rest of a double click meant for the request before this one.
          if (event.detail > 1) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        {...props}
      />
    </TitleContext>
  );
};

const ApprovalTitle = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    id={use(TitleContext)}
    data-slot="approval-title"
    className={cn("flex items-center gap-related text-control", className)}
    {...props}
  />
);

const ApprovalDescription = ({ className, ...props }: ComponentProps<"p">) => (
  <p
    data-slot="approval-description"
    className={cn("text-caption text-muted-foreground", className)}
    {...props}
  />
);

/** What would run, word for word. */
const ApprovalCommand = ({
  className,
  children,
  ...props
}: ComponentProps<"pre">) => (
  <pre
    data-slot="approval-command"
    dir="ltr"
    className={cn(
      "max-h-40 overflow-y-auto rounded-md surface-well px-2.5 py-2 font-mono text-metadata wrap-break-word whitespace-pre-wrap",
      className
    )}
    {...props}
  >
    <code>{children}</code>
  </pre>
);

/** The answers. Give each `Button` a `hotkey`, and return its promise so a failure shows there. */
const ApprovalActions = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="approval-actions"
    className={cn(
      "flex flex-wrap items-center justify-end gap-related",
      className
    )}
    {...props}
  />
);

export {
  Approval,
  ApprovalActions,
  ApprovalCommand,
  ApprovalDescription,
  ApprovalTitle,
};
