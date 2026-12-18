import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { dataFlag, missingContext } from "#internal/dom";
import { useStableCallback } from "#internal/use-stable-callback";

import { acceptAttribute, checkFiles, rejectFiles } from "./core";
import type { DropzoneOrigin, FileRejection, FileRules } from "./core";
import { registerZone } from "./router";
import type { DropzoneTarget, ZoneDragState } from "./router";

interface DropzoneDetails {
  /** Files that were offered but not accepted, with the reason for each. */
  rejected: FileRejection[];
  origin: DropzoneOrigin;
  /** The DOM event behind the intake, when there is one. */
  event: Event | undefined;
}

type DropzoneState = ZoneDragState & {
  disabled: boolean;
  target: DropzoneTarget;
};

interface DropzoneContextValue {
  state: DropzoneState;
  open: () => void;
  addFiles: (
    files: readonly File[],
    origin: DropzoneOrigin,
    event?: Event
  ) => boolean;
}

const DropzoneContext = React.createContext<DropzoneContextValue | null>(null);

const useDropzoneContext = (part: string) =>
  React.use(DropzoneContext) ?? missingContext(part, "<Dropzone.Root>");

/**
 * The surrounding dropzone: its drag state, `open()` for the file picker, and `addFiles()` to
 * pass files from another source, such as an editor's paste, through the same rules.
 */
const useDropzone = () => {
  const { state, open, addFiles } = useDropzoneContext("useDropzone");

  return { ...state, open, addFiles };
};

/** The surrounding dropzone, or `null` outside one, for parts that work with or without files. */
const useOptionalDropzone = () => {
  const context = React.use(DropzoneContext);

  return (
    context && {
      ...context.state,
      open: context.open,
      addFiles: context.addFiles,
    }
  );
};

// Root

interface DropzoneRootProps
  extends
    FileRules,
    Omit<useRender.ComponentProps<"div", DropzoneState>, "onDrop"> {
  /**
   * `"self"` receives files dropped on this element. `"page"` also receives files dropped
   * anywhere on the page outside another dropzone; the page dropzone used or opened most
   * recently wins, so one in an open dialog takes over from one behind it.
   */
  target?: DropzoneTarget;
  /** Rejects every file and blocks drops on this element from reaching the page. */
  disabled?: boolean;
  /**
   * Called once per drop, paste or picker choice. `files` holds the accepted files in order;
   * `details.rejected` explains the others. It is also called when every file was rejected.
   */
  onFiles?: (files: File[], details: DropzoneDetails) => void;
}

/**
 * Receives files dropped on it, or anywhere on the page with `target="page"`, pasted while
 * focus is inside it, or chosen with a `Dropzone.Trigger`. Every source goes through the
 * same `accept`, `maxSize` and `maxFiles` rules. Style the drag with `data-dragging` (files
 * will land here) and `data-drag-over` (the pointer is over this element).
 */
const dragAttributes = (
  { dragging, over }: ZoneDragState,
  disabled: boolean
) => ({
  "data-disabled": dataFlag(disabled),
  "data-drag-over": dataFlag(over),
  "data-dragging": dataFlag(dragging),
});

const DropzoneRoot = ({
  accept,
  maxFiles,
  maxSize,
  target = "self",
  disabled = false,
  onFiles,
  render,
  children,
  ...props
}: DropzoneRootProps) => {
  const [drag, setDrag] = React.useState<ZoneDragState>({
    dragging: false,
    over: false,
  });

  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const deliver = useStableCallback(
    (
      files: readonly File[],
      folders: ReadonlySet<File>,
      origin: DropzoneOrigin,
      event: Event | undefined
    ) => {
      if (files.length === 0) {
        return false;
      }

      const { accepted, rejected } = disabled
        ? rejectFiles(files, "disabled")
        : checkFiles(files, { accept, maxFiles, maxSize }, folders);

      onFiles?.(accepted, { event, origin, rejected });

      return !disabled;
    }
  );

  const isDisabled = useStableCallback(() => disabled);

  // Registers while mounted. React runs the returned cleanup when the element goes away.
  const zoneRef = React.useCallback(
    (element: HTMLElement) =>
      registerZone({
        receive: (files, folders, origin, event) => {
          deliver(files, folders, origin, event);
        },
        update: setDrag,
        element,
        isDisabled,
        target,
      }),
    [deliver, isDisabled, target]
  );

  const open = React.useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  const addFiles = React.useCallback(
    (files: readonly File[], origin: DropzoneOrigin, event?: Event) =>
      deliver(files, new Set(), origin, event),
    [deliver]
  );

  const state: DropzoneState = React.useMemo(
    () => ({ ...drag, disabled, target }),
    [drag, disabled, target]
  );

  const context = React.useMemo(
    () => ({ addFiles, open, state }),
    [addFiles, open, state]
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        children: (
          <>
            {children}
            <input
              ref={inputRef}
              type="file"
              hidden
              tabIndex={-1}
              aria-hidden
              accept={acceptAttribute(accept)}
              multiple={maxFiles !== 1}
              disabled={disabled}
              onChange={(event) => {
                const input = event.currentTarget;

                deliver(
                  [...(input.files ?? [])],
                  new Set(),
                  "picker",
                  event.nativeEvent
                );
                // Choosing the same file again should still report it.
                input.value = "";
              }}
            />
          </>
        ),
        ...dragAttributes(drag, disabled),
      },
      props
    ),
    ref: zoneRef,
    render,
    state,
  });

  return <DropzoneContext value={context}>{element}</DropzoneContext>;
};

// Trigger

type DropzoneTriggerProps = useRender.ComponentProps<"button", DropzoneState>;

/** Opens the file picker of the surrounding dropzone. */
const DropzoneTrigger = ({ render, type, ...props }: DropzoneTriggerProps) => {
  const { state, open } = useDropzoneContext("Dropzone.Trigger");

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        disabled: state.disabled,
        onClick: open,
        type: render ? type : (type ?? "button"),
      },
      props
    ),
    render,
    state,
  });
};

export { DropzoneRoot, DropzoneTrigger, useDropzone, useOptionalDropzone };

export type {
  DropzoneDetails,
  DropzoneRootProps,
  DropzoneState,
  DropzoneTriggerProps,
};

export type { DropzoneTarget } from "./router";
