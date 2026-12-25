import { getPagination } from "@erbium/core/pagination";
import type {
  PaginationItem,
  PaginationLayout,
  PaginationOptions,
} from "@erbium/core/pagination";
import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

type PaginationChangeReason =
  | "first-press"
  | "last-press"
  | "next-press"
  | "page-press"
  | "previous-press";

type PaginationChangeDetails = ChangeDetails<PaginationChangeReason>;

interface PaginationContext extends PaginationLayout {
  goTo: (
    page: number,
    reason: PaginationChangeReason,
    event: GestureResponderEvent
  ) => void;
}

const [Context, usePaginationContext] =
  createPartContext<PaginationContext>("Pagination.Root");

interface PaginationRootProps extends Omit<PaginationOptions, "page"> {
  children?: React.ReactNode;
  /** @default 1 */
  defaultPage?: number | undefined;
  onPageChange?:
    | ((page: number, details: PaginationChangeDetails) => void)
    | undefined;
  /** The current page, starting at 1. */
  page?: number | undefined;
}

/** Holds the page and lays out its neighbours, always as many of them. Renders no element. */
const Root = ({
  children,
  defaultPage = 1,
  onPageChange,
  page: pageProp,
  ...options
}: PaginationRootProps) => {
  const [page, setPage] = useControlledState<number, PaginationChangeReason>({
    defaultValue: defaultPage,
    onChange: onPageChange,
    value: pageProp,
  });

  const context: PaginationContext = {
    ...getPagination({ ...options, page }),
    goTo: (next, reason, event) => {
      setPage(next, reason, event);
    },
  };

  return (
    // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- the page lives here, so a render here is a change for every part.
    <Context.Provider value={context}>{children}</Context.Provider>
  );
};

interface PaginationItemsProps {
  /** Renders one page or gap. */
  children: (item: PaginationItem) => React.ReactNode;
}

/** The pages and gaps in order. Renders no element of its own. */
const Items = ({ children }: PaginationItemsProps) =>
  usePaginationContext("Pagination.Items").items.map((item) => (
    <React.Fragment key={item.type === "page" ? item.page : item.key}>
      {children(item)}
    </React.Fragment>
  ));

interface PaginationTargetState extends StateValues {
  /** Whether the part goes to the page on screen. */
  current: boolean;
  /** Whether a step has nowhere to go. */
  disabled: boolean;
}

type PaginationTargetProps = Omit<
  PressablePartProps<PaginationTargetState>,
  "disabled"
>;

interface TargetProps {
  label: string;
  props: PaginationTargetProps;
  reason: PaginationChangeReason;
  /** The page to go to. `undefined` when there is none. */
  target: number | undefined;
}

const Target = ({ label, props, reason, target }: TargetProps) => {
  const { goTo, page } = usePaginationContext("Pagination.Page");
  const current = target === page;
  const disabled = target === undefined;

  return (
    <Part
      as="pressable"
      own={{
        "aria-label": label,
        "aria-selected": current,
        onPress: (event: GestureResponderEvent) => {
          if (target !== undefined) {
            goTo(target, reason, event);
          }
        },
        role: "button",
        disabled,
      }}
      props={props}
      state={{ current, disabled }}
    />
  );
};

interface PaginationPageProps extends PaginationTargetProps {
  /** The page this part goes to. */
  page: number;
}

/** One page. Give it an `aria-label` in another language than English. */
const Page = ({ page, ...props }: PaginationPageProps) => (
  <Target
    label={`Page ${String(page)}`}
    props={props}
    reason="page-press"
    target={page}
  />
);

const Previous = (props: PaginationTargetProps) => (
  <Target
    label="Previous page"
    props={props}
    reason="previous-press"
    target={usePaginationContext("Pagination.Previous").previousPage}
  />
);

const Next = (props: PaginationTargetProps) => (
  <Target
    label="Next page"
    props={props}
    reason="next-press"
    target={usePaginationContext("Pagination.Next").nextPage}
  />
);

const First = (props: PaginationTargetProps) => {
  const { page } = usePaginationContext("Pagination.First");

  return (
    <Target
      label="First page"
      props={props}
      reason="first-press"
      target={page > 1 ? 1 : undefined}
    />
  );
};

const Last = (props: PaginationTargetProps) => {
  const { page, pageCount } = usePaginationContext("Pagination.Last");

  return (
    <Target
      label="Last page"
      props={props}
      reason="last-press"
      target={page < pageCount ? pageCount : undefined}
    />
  );
};

/** The page on screen and how many there are, as text. Screen readers say it when it changes. */
const Status = ({
  children,
  ...props
}: Omit<TextPartProps, "children"> & {
  /** Builds the text. By default "2 of 9". */
  children?: ((page: number, pageCount: number) => string) | undefined;
}) => {
  const { page, pageCount } = usePaginationContext("Pagination.Status");

  return (
    <Part
      as="text"
      own={{ "aria-live": "polite" }}
      props={{
        ...props,
        children:
          children?.(page, pageCount) ??
          `${String(page)} of ${String(pageCount)}`,
      }}
      state={{}}
    />
  );
};

/** Steps through pages that are kept in state. */
const Pagination = { First, Items, Last, Next, Page, Previous, Root, Status };

export { Pagination };

export type {
  PaginationChangeDetails,
  PaginationItem,
  PaginationItemsProps,
  PaginationPageProps,
  PaginationRootProps,
  PaginationTargetProps,
  PaginationTargetState,
};
