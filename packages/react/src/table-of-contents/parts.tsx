import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { createChangeDetails } from "../internal/change-details";
import type { ChangeDetails } from "../internal/change-details";
import { dataFlag, missingContext } from "../internal/dom";
import { useControlledState } from "../internal/use-controlled-state";
import { getEntryLevels } from "./core";
import type { TableOfContentsEntry } from "./core";
import type {
  TableOfContentsNavigateOptions,
  TableOfContentsSource,
} from "./source";
import { useScrollSpy } from "./use-scroll-spy";
import type { PinnedEntry } from "./use-scroll-spy";

type ActiveChangeDetails = ChangeDetails<"navigation" | "scroll">;

type NavigationDetails = ChangeDetails<
  "link" | "trigger",
  TableOfContentsNavigateOptions
>;

interface TableOfContentsRootProps extends React.PropsWithChildren {
  /** Where the entries come from, such as `useEntriesSource(headings)`. */
  source: TableOfContentsSource;
  /** The current entry, when the app keeps it. */
  activeId?: string | null;
  onActiveIdChange?: (id: string | null, details: ActiveChangeDetails) => void;
}

interface TableOfContentsContextValue {
  entries: readonly TableOfContentsEntry[];
  activeId: string | null;
  levels: ReadonlyMap<string, number>;
  navigate: (
    id: string,
    options?: Partial<TableOfContentsNavigateOptions>
  ) => void;
}

const TocContext = React.createContext<TableOfContentsContextValue | null>(
  null
);

const useTocContext = (part: string) =>
  React.use(TocContext) ?? missingContext(part, "<TableOfContents.Root>");

/** The entries, the one being read, and a way to go to any of them. */
const useTableOfContents = () => {
  const { activeId, entries, navigate } = useTocContext("useTableOfContents");

  return { activeId, entries, navigate };
};

/** Shares a source's entries and the one being read with every view inside it. Renders nothing. */
const TableOfContentsRoot = ({
  activeId: activeIdProp,
  children,
  onActiveIdChange,
  source,
}: TableOfContentsRootProps) => {
  const entries = React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    source.getSnapshot
  );

  const [activeId, setActiveId] = useControlledState<string | null>(
    activeIdProp,
    null
  );

  const pinned = React.useRef<PinnedEntry | null>(null);

  const change = (id: string | null, reason: ActiveChangeDetails["reason"]) => {
    if (id === activeId) {
      return;
    }

    const details: ActiveChangeDetails = createChangeDetails(reason);
    onActiveIdChange?.(id, details);

    if (!details.isCanceled) {
      setActiveId(id);
    }
  };

  useScrollSpy({
    onChange: (id) => {
      change(id, "scroll");
    },
    activeId,
    pinned,
    source,
  });

  const latestChange = React.useRef(change);

  React.useLayoutEffect(() => {
    latestChange.current = change;
  });

  const navigate = React.useCallback<TableOfContentsContextValue["navigate"]>(
    (id, { instant = false } = {}) => {
      pinned.current = { id, touched: false };
      latestChange.current(id, "navigation");
      source.navigate(id, { instant });
    },
    [source]
  );

  const levels = React.useMemo(() => {
    const ordered = getEntryLevels(entries);

    return new Map(entries.map(({ id }, index) => [id, ordered[index] ?? 0]));
  }, [entries]);

  const context = React.useMemo(
    () => ({ activeId, entries, levels, navigate }),
    [activeId, entries, levels, navigate]
  );

  return <TocContext value={context}>{children}</TocContext>;
};

const TitleContext = React.createContext<string | null>(null);

type TableOfContentsNavProps = useRender.ComponentProps<"nav">;

const TableOfContentsNav = ({ render, ...props }: TableOfContentsNavProps) => {
  const titleId = React.useId();

  const element = useRender({
    defaultTagName: "nav",
    props: mergeProps<"nav">(
      {
        "aria-label": "Table of contents",
        "aria-labelledby":
          props["aria-label"] === undefined ? titleId : undefined,
      },
      props
    ),
    render,
  });

  return <TitleContext value={titleId}>{element}</TitleContext>;
};

type TableOfContentsTitleProps = Omit<useRender.ComponentProps<"h2">, "id">;

const TableOfContentsTitle = ({
  render,
  ...props
}: TableOfContentsTitleProps) => {
  const id =
    React.use(TitleContext) ??
    missingContext("TableOfContents.Title", "<TableOfContents.Nav>");

  return useRender({
    defaultTagName: "h2",
    props: mergeProps<"h2">(props, { id }),
    render,
  });
};

interface TableOfContentsListProps extends Omit<
  useRender.ComponentProps<"ol">,
  "children"
> {
  /** Renders each entry, as Base UI's `Combobox.List` does, or the list's own items. */
  children?:
    | React.ReactNode
    | ((entry: TableOfContentsEntry, index: number) => React.ReactNode);
}

const TableOfContentsList = ({
  children,
  render,
  ...props
}: TableOfContentsListProps) => {
  const { entries } = useTocContext("TableOfContents.List");

  return useRender({
    defaultTagName: "ol",
    props: mergeProps<"ol">(props, {
      children:
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- children are nodes or a function of each entry; this reads that contract.
        typeof children === "function"
          ? // oxlint-disable-next-line typescript/promise-function-async -- React nodes may be promises; the list passes them on.
            entries.map((entry, index) => children(entry, index))
          : children,
    }),
    render,
  });
};

interface ItemContextValue {
  entry: TableOfContentsEntry;
  /** Whether the reader is in this entry. */
  active: boolean;
  /** Nesting level, from 0. */
  level: number;
}

const ItemContext = React.createContext<ItemContextValue | null>(null);

/** The surrounding item's entry, nesting level and whether it is being read. */
const useTableOfContentsItem = () =>
  React.use(ItemContext) ??
  missingContext("useTableOfContentsItem", "<TableOfContents.Item>");

// An interface has no implicit index signature, which Base UI's state type needs.
// oxlint-disable-next-line typescript/consistent-type-definitions
type ItemState = {
  active: boolean;
  level: number;
};

type LevelStyle = React.CSSProperties &
  Record<"--table-of-contents-level", number>;

interface TableOfContentsItemProps extends useRender.ComponentProps<
  "li",
  ItemState
> {
  entry: TableOfContentsEntry;
}

/**
 * One entry, for the parts inside it. Its nesting level is available as `data-level` and as the
 * `--table-of-contents-level` property, for indentation.
 */
const TableOfContentsItem = ({
  entry,
  render,
  ...props
}: TableOfContentsItemProps) => {
  const { activeId, levels } = useTocContext("TableOfContents.Item");
  const active = activeId === entry.id;
  const level = levels.get(entry.id) ?? 0;

  const context = React.useMemo(
    () => ({ active, entry, level }),
    [active, entry, level]
  );

  const levelStyle: LevelStyle = { "--table-of-contents-level": level };

  const element = useRender({
    render,
    defaultTagName: "li",
    props: mergeProps<"li">({ style: levelStyle }, props),
    state: { active, level },
  });

  return <ItemContext value={context}>{element}</ItemContext>;
};

// oxlint-disable-next-line typescript/consistent-type-definitions -- See `ItemState`.
type LinkState = {
  active: boolean;
};

interface NavigationProps {
  /**
   * Called before the jump. `details.cancel()` stops it, so the app can go there itself, or later
   * with `navigate` from `useTableOfContents`.
   */
  onNavigate?: (id: string, details: NavigationDetails) => void;
}

interface TableOfContentsLinkProps
  extends useRender.ComponentProps<"a", LinkState>, NavigationProps {}

interface TableOfContentsTriggerProps
  extends
    Omit<useRender.ComponentProps<"button", LinkState>, "type">,
    NavigationProps {}

const activeAttributes = (active: boolean) => ({
  "aria-current": active ? ("location" as const) : undefined,
  "data-active": dataFlag(active),
});

/** What `Link` and `Trigger` share: the item they belong to and the jump to its entry. */
const useItemNavigation = (
  part: string,
  onNavigate: NavigationProps["onNavigate"]
) => {
  const { navigate } = useTocContext(part);

  const { active, entry } =
    React.use(ItemContext) ?? missingContext(part, "<TableOfContents.Item>");

  return {
    active,
    entry,
    follow: (reason: NavigationDetails["reason"], event: React.MouseEvent) => {
      // A click without a pointer comes from the keyboard.
      const instant = event.detail === 0;

      const details: NavigationDetails = createChangeDetails(reason, event, {
        instant,
      });

      onNavigate?.(entry.id, details);

      if (!details.isCanceled) {
        navigate(entry.id, { instant });
      }
    },
  };
};

const isPlainClick = (event: React.MouseEvent) =>
  event.button === 0 &&
  ![event.altKey, event.ctrlKey, event.metaKey, event.shiftKey].includes(true);

/** Whether following the link stays in this page rather than opening or saving something. */
const canFollow = (link: HTMLAnchorElement) =>
  (link.target === "" || link.target === "_self") &&
  link.getAttribute("aria-disabled") !== "true" &&
  !link.hasAttribute("download");

const pointsToEntry = (link: HTMLAnchorElement, id: string) => {
  const location = link.ownerDocument.defaultView?.location;
  const url = URL.parse(link.href);

  if (!location || !url || url.origin !== location.origin) {
    return false;
  }

  if (url.pathname !== location.pathname || url.search !== location.search) {
    return false;
  }

  try {
    return decodeURIComponent(url.hash.slice(1)) === id;
  } catch {
    return false;
  }
};

/**
 * A fragment link to the item's entry, for entries with a URL. Without children it shows the
 * entry's title. Custom renderers can supply their own URL and anchor.
 */
const TableOfContentsLink = ({
  children,
  href,
  onNavigate,
  render,
  ...props
}: TableOfContentsLinkProps) => {
  const { active, entry, follow } = useItemNavigation(
    "TableOfContents.Link",
    onNavigate
  );

  return useRender({
    render,
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        ...activeAttributes(active),
        children: children ?? entry.title,
        href: href ?? `#${encodeURIComponent(entry.id)}`,
        onClick: (event) => {
          const link = event.currentTarget;

          if (
            event.defaultPrevented ||
            !isPlainClick(event) ||
            !(canFollow(link) && pointsToEntry(link, entry.id))
          ) {
            return;
          }

          event.preventDefault();
          follow("link", event);
        },
      },
      props
    ),
    state: { active },
  });
};

/**
 * A button that goes to the item's entry, for entries without a URL, such as headings in an
 * editor. Without children it shows the entry's title.
 */
const TableOfContentsTrigger = ({
  children,
  onNavigate,
  render,
  ...props
}: TableOfContentsTriggerProps) => {
  const { active, entry, follow } = useItemNavigation(
    "TableOfContents.Trigger",
    onNavigate
  );

  return useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...activeAttributes(active),
        children: children ?? entry.title,
        onClick: (event) => {
          if (!event.defaultPrevented) {
            follow("trigger", event);
          }
        },
      },
      props,
      { type: "button" }
    ),
    state: { active },
  });
};

export {
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsNav,
  TableOfContentsRoot,
  TableOfContentsTitle,
  TableOfContentsTrigger,
  useTableOfContents,
  useTableOfContentsItem,
};

export type {
  ActiveChangeDetails as TableOfContentsActiveChangeDetails,
  NavigationDetails as TableOfContentsNavigationDetails,
  TableOfContentsItemProps,
  TableOfContentsLinkProps,
  TableOfContentsListProps,
  TableOfContentsNavProps,
  TableOfContentsRootProps,
  TableOfContentsTitleProps,
  TableOfContentsTriggerProps,
};
