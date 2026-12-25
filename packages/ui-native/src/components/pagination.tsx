import { Pagination as PaginationPrimitive } from "@erbium-ui/react-native/pagination";
import type {
  PaginationPageProps,
  PaginationRootProps,
  PaginationTargetProps,
} from "@erbium-ui/react-native/pagination";
import { View } from "react-native";

import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";

import { Box } from "./box";
import { Button } from "./button";
import { Icon } from "./icon";

const Pagination = PaginationPrimitive.Root;
const PaginationItems = PaginationPrimitive.Items;

const stepHitSlop = hitSlopFor(32);

/** One page. */
const PaginationPage = ({
  children,
  page,
  ...props
}: Styled<PaginationPageProps>) => (
  <PaginationPrimitive.Page
    page={page}
    render={(own, { current }) => (
      <Button
        {...own}
        hitSlop={stepHitSlop}
        size="icon"
        variant={current ? "outline" : "ghost"}
      >
        {children ?? String(page)}
      </Button>
    )}
    {...props}
  />
);

/** The step to the page before. */
const PaginationPrevious = ({
  children,
  ...props
}: Styled<PaginationTargetProps>) => (
  <PaginationPrimitive.Previous
    render={
      <Button hitSlop={stepHitSlop} size="icon" variant="ghost">
        {children ?? <Icon className="rtl:-scale-x-100" name="chevron-left" />}
      </Button>
    }
    {...props}
  />
);

/** The step to the page after. */
const PaginationNext = ({
  children,
  ...props
}: Styled<PaginationTargetProps>) => (
  <PaginationPrimitive.Next
    render={
      <Button hitSlop={stepHitSlop} size="icon" variant="ghost">
        {children ?? <Icon className="rtl:-scale-x-100" name="chevron-right" />}
      </Button>
    }
    {...props}
  />
);

/** The pages left out between two others. */
const PaginationEllipsis = () => (
  <Box
    aria-hidden
    className="size-control items-center justify-center text-muted-foreground"
    importantForAccessibility="no-hide-descendants"
  >
    <Icon className="size-4" name="more-horizontal" />
  </Box>
);

interface PaginationLabels {
  next: string;
  page: (page: number) => string;
  previous: string;
}

interface PaginationControlsProps extends Omit<
  PaginationRootProps,
  "children"
> {
  /** What screen readers call the controls. */
  labels?: Partial<PaginationLabels> | undefined;
}

/** Both steps with the pages between them. */
const PaginationControls = ({ labels, ...props }: PaginationControlsProps) => (
  <Pagination {...props}>
    <View className="flex-row items-center justify-center gap-joined">
      <PaginationPrevious aria-label={labels?.previous ?? "Previous page"} />
      <PaginationItems>
        {(item) =>
          item.type === "page" ? (
            <PaginationPage
              aria-label={
                labels?.page?.(item.page) ?? `Page ${String(item.page)}`
              }
              page={item.page}
            />
          ) : (
            <PaginationEllipsis />
          )
        }
      </PaginationItems>
      <PaginationNext aria-label={labels?.next ?? "Next page"} />
    </View>
  </Pagination>
);

export {
  Pagination,
  PaginationControls,
  PaginationEllipsis,
  PaginationItems,
  PaginationNext,
  PaginationPage,
  PaginationPrevious,
};

export type { PaginationControlsProps, PaginationLabels };
