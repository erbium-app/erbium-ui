import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import { useRender } from "@base-ui/react/use-render";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { MouseEvent, ReactNode, RefObject } from "react";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { missingContext } from "#internal/dom";
import { useControlledState } from "#internal/use-controlled-state";

import { inactiveSnapshot } from "./source";
import type { SelectionSnapshot, SelectionSource } from "./source";

const imperativeAction = "imperative-action";

type SelectionPopoverViewChangeReason =
  | typeof imperativeAction
  | "trigger-press"
  | "escape-key"
  | "outside-press"
  | "focus-out"
  | "close-press";

type SelectionPopoverViewChangeDetails =
  ChangeDetails<SelectionPopoverViewChangeReason>;

interface SelectionPopoverContextValue {
  source: SelectionSource;
  snapshot: SelectionSnapshot;
  view: string;
  defaultView: string;
  setView: (
    view: string,
    reason: SelectionPopoverViewChangeReason,
    event?: Event
  ) => boolean;
  /** Registers an open popup, so focus moving into it keeps the selection's session. */
  register: (element: Element) => () => void;
}

const SelectionPopoverContext = createContext<
  SelectionPopoverContextValue | undefined
>(undefined);

const useSelectionPopoverContext = (part: string) =>
  use(SelectionPopoverContext) ??
  missingContext(part, "<SelectionPopover.Root>");

interface SelectionPopoverViewContextValue {
  value: string;
  primary: boolean;
}

const SelectionPopoverViewContext = createContext<
  SelectionPopoverViewContextValue | undefined
>(undefined);

// The open popup's element, where nested popups portal so focus in them stays inside the view.
const SelectionPopoverPopupContext = createContext<HTMLElement | null>(null);

/** The element of the selection popover popup around the caller, for nested popups to portal into. */
const useSelectionPopoverPopupElement = () => use(SelectionPopoverPopupContext);

/**
 * Where views render by default, given the content: its parent, so Tab moves from the content into
 * the view. A source whose content's parent belongs to another library, such as Tiptap's editor,
 * provides a container outside it.
 */
const SelectionPopoverContainerContext = createContext<
  (content: Element) => HTMLElement | null
>((content) => content.parentElement);

const useViewContext = (part: string) =>
  use(SelectionPopoverViewContext) ??
  missingContext(part, "<SelectionPopover.View>");

const holdSelection = (source: SelectionSource) => {
  source.hold();

  return () => {
    source.release();
  };
};

// Ends the default view when focus leaves the content for something outside the popover.
const dismissOnFocusOut = (
  source: SelectionSource,
  element: Element,
  popups: ReadonlySet<Element>
) => {
  const onFocusOut = (event: Event) => {
    const next = event instanceof FocusEvent ? event.relatedTarget : null;

    if (
      next instanceof Node &&
      !element.contains(next) &&
      ![...popups].some((popup) => popup.contains(next))
    ) {
      source.dismiss();
    }
  };

  element.addEventListener("focusout", onFocusOut);

  return () => {
    element.removeEventListener("focusout", onFocusOut);
  };
};

interface SelectionPopoverRootProps {
  /** The selection to follow, such as `useDomSelectionSource(ref)` or an editor's source. */
  source: SelectionSource;
  /** The open view, to control it. */
  view?: string;
  /**
   * The view a new selection opens. Other views hold the selection while they are open.
   * @default "toolbar"
   */
  defaultView?: string;
  onViewChange?: (
    view: string,
    eventDetails: SelectionPopoverViewChangeDetails
  ) => void;
  children?: ReactNode;
}

/**
 * Follows a selection and shows one view at a time beside it: the default view while the selection
 * is live, and other views, such as a prompt panel, while they hold it.
 */
const SelectionPopoverRoot = ({
  source,
  view: viewProp,
  defaultView = "toolbar",
  onViewChange,
  children,
}: SelectionPopoverRootProps) => {
  const snapshot = useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => inactiveSnapshot
  );

  const [view, setUncontrolledView] = useControlledState(viewProp, defaultView);
  const popups = useRef(new Set<Element>());

  const setView = useCallback(
    (next: string, reason: SelectionPopoverViewChangeReason, event?: Event) => {
      const details = createChangeDetails(reason, event);

      onViewChange?.(next, details);

      if (!details.isCanceled) {
        setUncontrolledView(next);
      }

      return !details.isCanceled;
    },
    [onViewChange, setUncontrolledView]
  );

  // A dismissed session starts over at the default view.
  useEffect(() => {
    if (!snapshot.active && view !== defaultView && viewProp === undefined) {
      setUncontrolledView(defaultView);
    }
  }, [defaultView, setUncontrolledView, snapshot.active, view, viewProp]);

  useEffect(() => source.connect(), [source]);

  // Views other than the default hold the selection while focus is in their popup.
  const holding = snapshot.active && view !== defaultView;
  useLayoutEffect(
    () => (holding ? holdSelection(source) : undefined),
    [holding, source]
  );

  // Focus leaving the content for anything but the popover ends the default view.
  useEffect(() => {
    const element = source.getElement();

    return element !== null && snapshot.active && view === defaultView
      ? dismissOnFocusOut(source, element, popups.current)
      : undefined;
  }, [defaultView, snapshot.active, source, view]);

  const register = useCallback((element: Element) => {
    popups.current.add(element);

    return () => {
      popups.current.delete(element);
    };
  }, []);

  const value = useMemo(
    () => ({ source, snapshot, view, defaultView, setView, register }),
    [defaultView, register, setView, snapshot, source, view]
  );

  return (
    <SelectionPopoverContext value={value}>{children}</SelectionPopoverContext>
  );
};

// The view's open state comes from the root, so the popover's own open and trigger props are left out.
type ViewPopoverProps = Pick<
  Popover.Root.Props,
  "actionsRef" | "modal" | "onOpenChange" | "onOpenChangeComplete"
>;

interface SelectionPopoverViewProps extends ViewPopoverProps {
  children?: ReactNode;
  /** The view's name. Open while it is the root's view and the selection is active. */
  value: string;
}

const targetOf = (event: Event | undefined) => {
  if (event instanceof FocusEvent) {
    return event.relatedTarget;
  }

  return event?.target ?? null;
};

interface ClosingView {
  source: SelectionSource;
  primary: boolean;
  defaultView: string;
  setView: SelectionPopoverContextValue["setView"];
}

// Steps back from a held view, or hides the default view, when Base UI closes a view's popover.
const closeView = (
  { source, primary, defaultView, setView }: ClosingView,
  reason: string,
  event: Event | undefined
) => {
  const target = targetOf(event);

  const inContent =
    target instanceof Node && source.getElement()?.contains(target) === true;

  if (reason === "escape-key" || reason === "close-press") {
    if (primary) {
      source.dismiss();
    } else if (setView(defaultView, reason, event)) {
      source.restore();
    }
  } else if (reason === "outside-press" || reason === "focus-out") {
    // The content's own presses and focus are the selection's to handle.
    if (!primary && !setView(defaultView, reason, event)) {
      return;
    }

    if (!inContent) {
      source.dismiss();
    }
  } else if (!primary) {
    setView(defaultView, imperativeAction, event);
  }
};

/**
 * One view of the popover: a Base UI popover open while it is the current view. Escape steps back
 * from a held view to the default view and restores the selection; pressing outside ends it.
 */
const SelectionPopoverView = ({
  value,
  modal = false,
  onOpenChange,
  children,
  ...props
}: SelectionPopoverViewProps) => {
  const { source, snapshot, view, defaultView, setView } =
    useSelectionPopoverContext("SelectionPopover.View");

  const primary = value === defaultView;
  const open = snapshot.active && view === value;
  const viewContext = useMemo(() => ({ value, primary }), [primary, value]);

  return (
    <Popover.Root
      {...props}
      modal={modal}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);

        if (next || details.isCanceled) {
          return;
        }

        closeView(
          { source, primary, defaultView, setView },
          details.reason,
          details.event
        );
      }}
      open={open}
    >
      <SelectionPopoverViewContext value={viewContext}>
        {children}
      </SelectionPopoverViewContext>
    </Popover.Root>
  );
};

// The default container as a ref, which Base UI reads when a view opens rather than while it
// renders: the content can be attached or moved after the popover first renders, as a ref is, or
// Tiptap's editor when it mounts.
const besideContent = (
  source: SelectionSource,
  containerOf: (content: Element) => HTMLElement | null
): RefObject<HTMLElement | null> => ({
  get current() {
    const content = source.getElement();

    return content === null ? null : containerOf(content);
  },
});

type SelectionPopoverPortalProps = Popover.Portal.Props;

// Beside the content, the portal's element is a sibling in the consumer's layout: in a flex or grid
// parent it would take a gap and move the content, and the selection with it, whenever a view opens.
// Its children are positioned, so it takes no box of its own.
// oxlint-disable-next-line shadcn/no-inline-styles -- the headless package ships no stylesheet, and the portal must stay out of the consumer's layout.
const besideStyle = { display: "contents" } as const;

/**
 * Portals the view. By default it renders beside the content, so Tab moves from the content into
 * the default view, without taking part in the content's layout.
 */
const SelectionPopoverPortal = ({
  container,
  style,
  ...props
}: SelectionPopoverPortalProps) => {
  const { source } = useSelectionPopoverContext("SelectionPopover.Portal");
  const containerOf = use(SelectionPopoverContainerContext);

  const beside = useMemo(
    () => besideContent(source, containerOf),
    [containerOf, source]
  );

  return (
    <Popover.Portal
      container={container ?? beside}
      style={style ?? (container === undefined ? besideStyle : undefined)}
      {...props}
    />
  );
};

type SelectionPopoverMenuViewProps = Pick<
  Menu.Root.Props,
  "children" | "onOpenChange" | "loopFocus"
> & { value: string };

/** A held view backed by a single Base UI menu. Items can replace the list
 * in place. The caller ends the session with back() or dismiss(). */
const SelectionPopoverMenuView = ({
  value,
  onOpenChange,
  ...props
}: SelectionPopoverMenuViewProps) => {
  const { source, snapshot, view, defaultView, setView } =
    useSelectionPopoverContext("SelectionPopover.MenuView");

  return (
    <Menu.Root
      {...props}
      modal={false}
      open={snapshot.active && view === value}
      onOpenChange={(next, details) => {
        onOpenChange?.(next, details);

        if (next || details.isCanceled) {
          return;
        }

        if (details.reason === "item-press") {
          details.cancel();

          return;
        }

        closeView(
          { primary: value === defaultView, source, defaultView, setView },
          details.reason,
          details.event
        );
      }}
    />
  );
};

type SelectionPopoverMenuInputProps = Menu.Input.Props & {
  /** Called on Enter when no menu item matches the typed value. */
  onSubmitValue?: (value: string) => void;
};

const SelectionPopoverMenuInput = ({
  onSubmitValue,
  onKeyDown,
  ...props
}: SelectionPopoverMenuInputProps) => (
  <Menu.Input
    {...props}
    onKeyDown={(event) => {
      onKeyDown?.(event);

      if (
        event.baseUIHandlerPrevented === true ||
        event.defaultPrevented ||
        event.nativeEvent.isComposing
      ) {
        event.preventBaseUIHandler();

        return;
      }

      // Base UI handles every navigation key, including Enter on the active item.
      const input = event.currentTarget;

      if (
        event.key === "Enter" &&
        onSubmitValue &&
        !input.readOnly &&
        !input.hasAttribute("aria-activedescendant")
      ) {
        event.preventBaseUIHandler();
        event.preventDefault();
        const value = input.value.trim();

        if (value) {
          onSubmitValue(value);
        }
      }
    }}
  />
);

type SelectionPopoverTriggerProps = useRender.ComponentProps<"button"> & {
  /** The view to open when the button is pressed. */
  view: string;
};

const SelectionPopoverTrigger = ({
  view,
  render,
  onClick,
  ...props
}: SelectionPopoverTriggerProps) => {
  const { setView } = useSelectionPopoverContext("SelectionPopover.Trigger");

  return useRender({
    render,
    defaultTagName: "button",
    props: {
      type: "button" as const,
      ...props,
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          setView(view, "trigger-press", event.nativeEvent);
        }
      },
    },
  });
};

type SelectionPopoverPositionerProps = Omit<
  Popover.Positioner.Props,
  "anchor"
> & {
  anchor?: "selection" | "block" | Popover.Positioner.Props["anchor"];
};

const useAnchor = (anchor: SelectionPopoverPositionerProps["anchor"]) => {
  const { snapshot } = useSelectionPopoverContext(
    "SelectionPopover.Positioner"
  );

  return anchor === "block" || anchor === "selection"
    ? snapshot.anchors?.[anchor]
    : (anchor ?? snapshot.anchors?.selection);
};

const SelectionPopoverPositioner = ({
  anchor,
  ...props
}: SelectionPopoverPositionerProps) => (
  <Popover.Positioner anchor={useAnchor(anchor)} {...props} />
);

type SelectionPopoverMenuPositionerProps = Omit<
  Menu.Positioner.Props,
  "anchor"
> &
  Pick<SelectionPopoverPositionerProps, "anchor">;

const SelectionPopoverMenuPositioner = ({
  anchor = "block",
  ...props
}: SelectionPopoverMenuPositionerProps) => (
  <Menu.Positioner anchor={useAnchor(anchor)} {...props} />
);

type SelectionPopoverPopupProps = Popover.Popup.Props;

const isEditableTarget = (target: EventTarget) =>
  target instanceof Element &&
  target.closest("input, textarea, select, [contenteditable='true']") !== null;

/**
 * The view's container. In the default view focus stays in the content and a press keeps the
 * selection; other views take focus like any popover.
 */
const SelectionPopoverPopup = ({
  ref,
  initialFocus,
  finalFocus = false,
  onMouseDown,
  children,
  ...props
}: SelectionPopoverPopupProps) => {
  const { register } = useSelectionPopoverContext("SelectionPopover.Popup");
  const { primary } = useViewContext("SelectionPopover.Popup");
  const [element, setElement] = useState<HTMLElement | null>(null);

  useEffect(
    () => (element ? register(element) : undefined),
    [element, register]
  );

  return useRender({
    ref: [setElement, ref ?? null],
    render: (
      <Popover.Popup
        finalFocus={finalFocus}
        initialFocus={initialFocus ?? (primary ? false : undefined)}
        {...props}
        onMouseDown={(event) => {
          onMouseDown?.(event);

          // A press in the default view keeps the selection and the content's focus.
          if (
            primary &&
            !event.defaultPrevented &&
            event.button === 0 &&
            !isEditableTarget(event.target)
          ) {
            event.preventDefault();
          }
        }}
      >
        <SelectionPopoverPopupContext value={element}>
          {children}
        </SelectionPopoverPopupContext>
      </Popover.Popup>
    ),
  });
};

interface UseSelectionPopoverReturn {
  /** Whether the source has a selection the popover acts on. */
  active: boolean;
  /** The open view. */
  view: string;
  /** Opens a view. A view other than the default holds the selection. */
  setView: (view: string, event?: Event) => void;
  /** Returns to the default view and restores the selection. */
  back: (event?: Event) => void;
  /** Ends the session until the selection changes. */
  dismiss: (event?: Event) => void;
  /** Where views can anchor, while a selection is active. */
  anchors: SelectionSnapshot["anchors"];
}

/** The popover's view and anchors, for buttons that open a panel and for shortcuts. */
const useSelectionPopover = (): UseSelectionPopoverReturn => {
  const { snapshot, view, setView, defaultView, source } =
    useSelectionPopoverContext("useSelectionPopover");

  return useMemo(
    () => ({
      view,
      active: snapshot.active,
      anchors: snapshot.anchors,
      back: (event?: Event) => {
        if (setView(defaultView, imperativeAction, event)) {
          source.restore();
        }
      },
      dismiss: (event?: Event) => {
        if (
          view === defaultView ||
          setView(defaultView, imperativeAction, event)
        ) {
          source.dismiss();
        }
      },
      setView: (next: string, event?: Event) => {
        setView(next, imperativeAction, event);
      },
    }),
    [defaultView, setView, snapshot, source, view]
  );
};

export {
  SelectionPopoverContainerContext,
  SelectionPopoverMenuInput,
  SelectionPopoverMenuView,
  SelectionPopoverMenuPositioner,
  SelectionPopoverPopup,
  SelectionPopoverPortal,
  SelectionPopoverPositioner,
  SelectionPopoverRoot,
  SelectionPopoverTrigger,
  SelectionPopoverView,
  useSelectionPopover,
  useSelectionPopoverPopupElement,
};

export type {
  SelectionPopoverMenuInputProps,
  SelectionPopoverMenuViewProps,
  SelectionPopoverMenuPositionerProps,
  SelectionPopoverPopupProps,
  SelectionPopoverPortalProps,
  SelectionPopoverPositionerProps,
  SelectionPopoverRootProps,
  SelectionPopoverViewChangeDetails,
  SelectionPopoverViewChangeReason,
  SelectionPopoverTriggerProps,
  SelectionPopoverViewProps,
  UseSelectionPopoverReturn,
};
