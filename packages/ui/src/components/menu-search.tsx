import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import * as React from "react";

import {
  menuEmptyClassName,
  menuListClassName,
} from "../classes/dropdown-menu";
import { searchInputClassName } from "../classes/menu-search";
import { focusSearchInput } from "../lib/focus-search-input";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { Icon } from "./icon";
import { ScrollArea } from "./scroll-area";
import { Separator } from "./separator";

const MenuSearchContext = React.createContext<(() => void) | null>(null);

/**
 * Base UI's `Menu.FilterProvider`, holding the query so the search clear can empty it. Base UI's
 * clear also focuses the field, which raises the on-screen keyboard after a tap; with a mouse, the
 * popup already keeps focus in the field.
 */
const MenuSearchProvider = ({ children }: { children: React.ReactNode }) => {
  const [query, setQuery] = React.useState("");

  const clear = React.useCallback(() => {
    setQuery("");
  }, []);

  return (
    <MenuSearchContext value={clear}>
      <MenuPrimitive.FilterProvider
        autoHighlight
        value={query}
        onValueChange={setQuery}
      >
        {children}
      </MenuPrimitive.FilterProvider>
    </MenuSearchContext>
  );
};

const MenuSearchClear = () => {
  const clear = React.use(MenuSearchContext);

  return (
    <MenuPrimitive.Clear
      aria-label="Clear search"
      render={<Button variant="ghost" size="icon-xs" />}
      onClick={(event) => {
        if (clear !== null) {
          event.preventBaseUIHandler();
          clear();
        }
      }}
    >
      <Icon name="x" aria-hidden="true" />
    </MenuPrimitive.Clear>
  );
};

/** Fixed flush header. Menu owns filtering, focus, and keyboard navigation. */
const MenuSearch = ({
  className,
  placeholder = "Search actions…",
  ...props
}: MenuPrimitive.Input.Props) => (
  <div data-slot="menu-search" className="shrink-0">
    <div
      className="flex search-input-row items-center"
      onPointerDown={(event) => {
        focusSearchInput(event.currentTarget, event);
      }}
    >
      <Icon
        name="search-01"
        aria-hidden="true"
        className="size-control-icon shrink-0 text-muted-foreground"
      />
      <MenuPrimitive.Input
        data-slot="menu-search-input"
        aria-label="Search actions"
        placeholder={placeholder}
        className={cn(searchInputClassName, className)}
        {...props}
      />
      <MenuSearchClear />
    </div>
    <Separator variant="full" />
  </div>
);

/**
 * The scrolling frame of a menu list. Only the list scrolls; search and other popup siblings stay
 * fixed. Wrap a Menu-based list part in it.
 */
const MenuScroll = ({ children }: { children: React.ReactNode }) => (
  <ScrollArea
    className="flex max-h-72 min-h-0 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName="min-h-0 max-h-72 flex-1 overflow-x-hidden! scroll-py-1"
  >
    {children}
  </ScrollArea>
);

/**
 * The scrolling frame of a whole menu popup, so long menus use the shared scrollbar. A searchable
 * menu passes its children through: its `MenuList` scrolls on its own below the fixed search.
 */
const MenuPopupScroll = ({
  children,
}: {
  children: React.ReactNode;
}): React.ReactNode => {
  if (React.use(MenuSearchContext) !== null) {
    return children;
  }

  return (
    <ScrollArea
      className="flex min-h-0 flex-col overflow-hidden"
      fade="vertical"
      scrollbar="thin"
      viewportClassName="min-h-0 flex-1 overflow-x-hidden! overscroll-contain scroll-py-1"
      contentClassName="p-1"
    >
      {children}
    </ScrollArea>
  );
};

/** Ends a searchable menu's scope, so a plain submenu inside it scrolls as a whole. */
const MenuSearchBoundary = ({ children }: { children: React.ReactNode }) => (
  <MenuSearchContext value={null}>{children}</MenuSearchContext>
);

const MenuList = ({
  className,
  children,
  ...props
}: MenuPrimitive.List.Props) => (
  <MenuScroll>
    <MenuPrimitive.List
      data-slot="menu-list"
      className={cn(menuListClassName, className)}
      {...props}
    >
      {children}
    </MenuPrimitive.List>
  </MenuScroll>
);

const MenuEmpty = ({
  className,
  children = "No actions found.",
  ...props
}: MenuPrimitive.Empty.Props) => (
  <MenuPrimitive.Empty
    data-slot="menu-empty"
    className={cn(menuEmptyClassName, className)}
    {...props}
  >
    {children}
  </MenuPrimitive.Empty>
);

export {
  MenuEmpty,
  MenuList,
  MenuPopupScroll,
  MenuScroll,
  MenuSearch,
  MenuSearchBoundary,
  MenuSearchProvider,
};
