import * as React from "react";

import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import { Icon } from "./icon";
import { Link, useOpenLink } from "./link";
import type { LinkProps } from "./link";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu";
import { Text } from "./text";
import type { TextProps } from "./text";

const BreadcrumbNav = (props: BoxProps) => (
  <Box aria-label="Breadcrumb" role="navigation" {...props} />
);

const BreadcrumbList = ({ className, ...props }: BoxProps) => (
  <Box
    role="list"
    {...props}
    className={cn(
      "flex-row flex-wrap items-center gap-tight text-caption text-muted-foreground",
      className
    )}
  />
);

const BreadcrumbItem = ({ className, ...props }: BoxProps) => (
  <Box
    role="listitem"
    {...props}
    className={cn("shrink flex-row items-center gap-tight", className)}
  />
);

/** A parent page. */
const BreadcrumbLink = ({ className, ...props }: LinkProps) => (
  <Link
    {...props}
    className={cn(
      "shrink text-caption text-muted-foreground no-underline",
      className
    )}
  />
);

const BreadcrumbPage = ({ className, ...props }: TextProps) => (
  <Text
    aria-current="page"
    {...props}
    className={cn("shrink text-caption text-foreground", className)}
  />
);

const BreadcrumbSeparator = ({ children, ...props }: BoxProps) => (
  <Box aria-hidden iconClassName="size-3.5" {...props}>
    {children ?? <Icon className="rtl:rotate-180" name="chevron-right" />}
  </Box>
);

const BreadcrumbEllipsis = ({ className, ...props }: BoxProps) => (
  <Box
    aria-hidden
    {...props}
    className={cn("size-5 items-center justify-center", className)}
  >
    <Icon name="more-horizontal" />
  </Box>
);

interface BreadcrumbDestination extends Pick<LinkProps, "href" | "onPress"> {
  id?: string | undefined;
  label: string;
}

interface BreadcrumbTrailProps extends Omit<BoxProps, "children"> {
  children?: never;
  currentPage: string;
  /** The parent pages in path order, without the current one. */
  items: readonly BreadcrumbDestination[];
  /** What screen readers call the button for the hidden pages. */
  overflowLabel?: string | undefined;
  separator?: React.ReactNode;
}

/** With more parents than this, those in the middle move into a menu. */
const visibleParents = 2;

const keyOf = ({ href, id, label }: BreadcrumbDestination) =>
  id ?? href ?? label;

/** The whole path. The root and the nearest parent stay in view; a menu holds the ones between. */
const BreadcrumbTrail = ({
  currentPage,
  items,
  overflowLabel = "Show hidden parent pages",
  separator,
  ...props
}: BreadcrumbTrailProps) => {
  const hidden = items.length > visibleParents ? items.slice(1, -1) : [];
  const shown = hidden.length > 0 ? [items[0], items.at(-1)] : items;

  const crumbs = shown.flatMap((item) =>
    item === undefined
      ? []
      : [
          <BreadcrumbItem key={keyOf(item)}>
            <BreadcrumbLink
              href={item.href}
              numberOfLines={1}
              // oxlint-disable-next-line react/jsx-handler-names -- the destination brings its own handler.
              onPress={item.onPress}
            >
              {item.label}
            </BreadcrumbLink>
          </BreadcrumbItem>,
        ]
  );

  if (hidden.length > 0) {
    crumbs.splice(
      1,
      0,
      <BreadcrumbItem key="overflow">
        <Menu>
          <MenuTrigger
            render={
              <Button aria-label={overflowLabel} size="icon-xs" variant="ghost">
                <Icon name="more-horizontal" />
              </Button>
            }
          />
          <MenuContent align="start">
            {hidden.map((item) => (
              <BreadcrumbMenuItem item={item} key={keyOf(item)} />
            ))}
          </MenuContent>
        </Menu>
      </BreadcrumbItem>
    );
  }

  return (
    <BreadcrumbNav {...props}>
      <BreadcrumbList>
        {crumbs.map((crumb) => (
          <React.Fragment key={crumb.key}>
            {crumb}
            <BreadcrumbSeparator>{separator}</BreadcrumbSeparator>
          </React.Fragment>
        ))}
        <BreadcrumbItem>
          <BreadcrumbPage>{currentPage}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </BreadcrumbNav>
  );
};

const BreadcrumbMenuItem = ({ item }: { item: BreadcrumbDestination }) => {
  const open = useOpenLink(item);

  return (
    <MenuItem onPress={open} role="link">
      {item.label}
    </MenuItem>
  );
};

type BreadcrumbProps =
  | (BoxProps & { items?: undefined })
  | BreadcrumbTrailProps;

/** The path to the current page. Pass `items`, or compose the parts for one of your own. */
const Breadcrumb = (props: BreadcrumbProps) =>
  props.items === undefined ? (
    <BreadcrumbNav {...props} />
  ) : (
    <BreadcrumbTrail {...props} />
  );

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
};

export type { BreadcrumbDestination, BreadcrumbProps };
