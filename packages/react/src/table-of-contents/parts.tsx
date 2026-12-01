import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { createChangeDetails } from "../internal/change-details";
import type { ChangeDetails } from "../internal/change-details";
import { dataFlag, missingContext } from "../internal/dom";
import { useControlledState } from "../internal/use-controlled-state";
import type { TableOfContentsEntry } from "./core";
import { followHeading, resolveHeading } from "./scroll";
import { useScrollSpy } from "./use-scroll-spy";

type NavigationDetails = ChangeDetails<"link" | "trigger">;

type ActiveChangeDetails = ChangeDetails<"scroll">;

interface TableOfContentsRootProps extends React.PropsWithChildren {
  items: readonly TableOfContentsEntry[];
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveIdChange?: (id: string | null, details: ActiveChangeDetails) => void;
  onNavigate?: (id: string, details: NavigationDetails) => void;
  contentRoot?: HTMLElement | null;
  scrollRoot?: HTMLElement | null;
}

type DeferNavigation = (navigate: () => void) => void;

interface TableOfContentsContextValue {
  items: readonly TableOfContentsEntry[];
  activeId: string | null;
  navigate: (
    id: string,
    reason: NavigationDetails["reason"],
    event: React.MouseEvent,
    deferNavigation?: DeferNavigation
  ) => void;
}

const TocContext = React.createContext<TableOfContentsContextValue | null>(
  null
);

const TitleContext = React.createContext<string | null>(null);

const useTocContext = (part: string) =>
  React.use(TocContext) ?? missingContext(part, "<TableOfContents.Root>");

const useTableOfContents = () => {
  const { activeId, items } = useTocContext("useTableOfContents");

  return { activeId, items };
};

const TableOfContentsRoot = ({
  activeId: controlledId,
  children,
  contentRoot = null,
  defaultActiveId = null,
  items,
  onActiveIdChange,
  onNavigate,
  scrollRoot = null,
}: TableOfContentsRootProps) => {
  const [activeId, setActiveId] = useControlledState(
    controlledId,
    defaultActiveId
  );

  const cancelScroll = React.useRef<(() => void) | undefined>(undefined);

  useScrollSpy({
    contentRoot,
    scrollRoot,
    enabled: controlledId === undefined,
    ids: items.map(({ id }) => encodeURIComponent(id)).join(","),
    onChange: (id) => {
      if (id !== activeId) {
        const details = createChangeDetails("scroll");
        onActiveIdChange?.(id, details);

        if (!details.isCanceled) {
          setActiveId(id);
        }
      }
    },
  });

  // Changing either DOM root invalidates a scroll already in progress.
  React.useEffect(
    () => () => cancelScroll.current?.(),
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the roots are not read, but the cleanup must run when they change.
    [contentRoot, scrollRoot]
  );

  const navigate = React.useCallback<TableOfContentsContextValue["navigate"]>(
    (id, reason, event, deferNavigation) => {
      const details = createChangeDetails(reason, event);
      onNavigate?.(id, details);

      if (details.isCanceled || event.defaultPrevented) {
        event.preventDefault();

        return;
      }

      if (reason === "trigger") {
        return;
      }

      const document = event.currentTarget.ownerDocument;
      const window = document.defaultView;

      if (!window || !resolveHeading(id, document, contentRoot)) {
        return;
      }

      event.preventDefault();

      const instant = event.detail === 0;

      const follow = () => {
        const target = resolveHeading(id, document, contentRoot);

        if (target) {
          cancelScroll.current?.();
          cancelScroll.current = followHeading(target, scrollRoot, instant);
        }
      };

      if (deferNavigation) {
        deferNavigation(follow);
      } else {
        follow();
      }
    },
    [contentRoot, onNavigate, scrollRoot]
  );

  const context = React.useMemo(
    () => ({ activeId, items, navigate }),
    [activeId, items, navigate]
  );

  return <TocContext value={context}>{children}</TocContext>;
};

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

type TableOfContentsListProps = useRender.ComponentProps<"ol">;

const TableOfContentsList = ({ render, ...props }: TableOfContentsListProps) =>
  useRender({ defaultTagName: "ol", props, render });

interface TableOfContentsItemProps extends useRender.ComponentProps<"li"> {
  depth?: number;
}

const TableOfContentsItem = ({
  depth,
  render,
  ...props
}: TableOfContentsItemProps) =>
  useRender({ props, render, defaultTagName: "li", state: { depth } });

/** A same-document link. Custom renderers can supply their own URL and anchor. */
interface TableOfContentsLinkProps extends useRender.ComponentProps<
  "a",
  LinkState
> {
  targetId: string;
  /** Schedules navigation after an enclosing popup has closed. */
  deferNavigation?: DeferNavigation;
}

interface LinkState {
  active: boolean;
}

const activeAttributes = (active: boolean) => ({
  "aria-current": active ? ("location" as const) : undefined,
  "data-active": dataFlag(active),
});

const pointsToHeading = (link: HTMLAnchorElement, id: string) => {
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

const TableOfContentsLink = ({
  deferNavigation,
  href,
  render,
  targetId,
  ...props
}: TableOfContentsLinkProps) => {
  const { activeId, navigate } = useTocContext("TableOfContents.Link");
  const active = activeId === targetId;

  return useRender({
    render,
    defaultTagName: "a",
    props: mergeProps<"a">(
      {
        ...activeAttributes(active),
        href: href ?? `#${encodeURIComponent(targetId)}`,
        onClick: (event) => {
          const link = event.currentTarget;

          const modified =
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

          const sameContext = link.target === "" || link.target === "_self";
          const available = link.getAttribute("aria-disabled") !== "true";

          const canFollow =
            sameContext && available && !link.hasAttribute("download");

          if (
            !canFollow ||
            modified ||
            event.defaultPrevented ||
            event.button !== 0
          ) {
            return;
          }

          if (pointsToHeading(link, targetId)) {
            navigate(targetId, "link", event, deferNavigation);
          }
        },
      },
      props
    ),
    state: { active },
  });
};

interface TableOfContentsTriggerProps extends Omit<
  useRender.ComponentProps<"button", LinkState>,
  "type"
> {
  targetId: string;
}

const TableOfContentsTrigger = ({
  render,
  targetId,
  ...props
}: TableOfContentsTriggerProps) => {
  const { activeId, navigate } = useTocContext("TableOfContents.Trigger");
  const active = activeId === targetId;

  return useRender({
    render,
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...activeAttributes(active),
        onClick: (event) => {
          if (!event.defaultPrevented) {
            navigate(targetId, "trigger", event);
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
