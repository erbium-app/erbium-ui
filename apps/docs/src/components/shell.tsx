import { AppShell, AppShellContent } from "@erbium/ui/blocks/app-shell";
import { ThemeToggle } from "@erbium/ui/blocks/theme-toggle";
import { Button } from "@erbium/ui/components/button";
import { CardDescription, CardTitle } from "@erbium/ui/components/card";
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandItem,
} from "@erbium/ui/components/command";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@erbium/ui/components/hover-card";
import { Icon } from "@erbium/ui/components/icon";
import { Kbd } from "@erbium/ui/components/kbd";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import type { LogoLoaderHandle } from "@erbium/ui/components/logo-loader";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemBadge,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarSection,
  SidebarSectionLabel,
  SidebarTrigger,
  useSidebar,
} from "@erbium/ui/components/sidebar";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useRouter } from "@tanstack/react-router";
import { useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { releases } from "virtual:docs-catalog";

import { navigationGroups } from "@/content/catalog";
import { releaseDay, wasRecentlyUpdated } from "@/content/release-date";

import { SidebarShowcase } from "./sidebar-showcase";

// Navigations that resolve faster than this never move the logo.
const navigationIndicatorDelay = 150;

const Brand = () => {
  const logo = useRef<LogoLoaderHandle>(null);
  const navigating = useRouterPending();

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-related text-body font-semibold text-foreground"
      aria-label="Erbium UI home"
      onPointerEnter={() => logo.current?.replay()}
    >
      {/* The logo doubles as the navigation indicator. */}
      <LogoLoader
        ref={logo}
        loading={navigating}
        delay={navigationIndicatorDelay}
      />
      <span
        className="inline-flex items-baseline gap-(--docs-tight-gap) text-subtitle whitespace-nowrap"
        aria-hidden="true"
      >
        Erbium <span className="font-medium text-link">UI</span>
      </span>
    </Link>
  );
};

const currentReleaseDay = () => releaseDay(Date.now());
const builtReleaseDay = () => releases.builtOn;

const subscribeReleaseDay = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);

  return () => {
    window.clearInterval(timer);
  };
};

const RecentlyUpdated = () => (
  <>
    <span aria-hidden="true" className="size-1.5 rounded-full bg-link" />
    <span className="sr-only">Recently updated</span>
  </>
);

// Every page is a leaf, and the home page's path prefixes all the others.
const exactPageMatch = { exact: true };

const DocumentationNavLink = ({
  page,
  recentlyUpdated,
}: {
  page: (typeof navigationGroups)[number]["items"][number];
  recentlyUpdated: boolean;
}) => {
  const { isMobile } = useSidebar();

  const hasPreview =
    !isMobile && "kind" in page && page.description.trim() !== "";

  const link = (
    <SidebarItemLink to={page.href} activeOptions={exactPageMatch}>
      <SidebarItemLabel>{page.title}</SidebarItemLabel>
    </SidebarItemLink>
  );

  return (
    <SidebarItem>
      {hasPreview ? (
        <HoverCard>
          <HoverCardTrigger render={link} />
          <HoverCardContent
            side="inline-end"
            align="start"
            sideOffset={8}
            className="grid w-72 max-w-(--available-width) gap-related overflow-hidden motion-reduce:animate-none"
          >
            {page.hasShowcase && <SidebarShowcase path={page.href} />}
            <div className="grid gap-tight">
              <CardTitle>{page.title}</CardTitle>
              <CardDescription>{page.description}</CardDescription>
            </div>
          </HoverCardContent>
        </HoverCard>
      ) : (
        link
      )}
      {recentlyUpdated && (
        <SidebarItemBadge>
          <RecentlyUpdated />
        </SidebarItemBadge>
      )}
    </SidebarItem>
  );
};

const Navigation = () => {
  const today = useSyncExternalStore(
    subscribeReleaseDay,
    currentReleaseDay,
    builtReleaseDay
  );

  return (
    <SidebarNav label="Documentation">
      {navigationGroups.map((group) => (
        <SidebarSection key={group.title}>
          <SidebarSectionLabel>{group.title}</SidebarSectionLabel>
          <SidebarList>
            {group.items.map((page) => (
              <DocumentationNavLink
                key={page.href}
                page={page}
                recentlyUpdated={
                  releases.changed[page.href]?.some((day) =>
                    wasRecentlyUpdated(day, today)
                  ) === true
                }
              />
            ))}
          </SidebarList>
        </SidebarSection>
      ))}
    </SidebarNav>
  );
};

const SidebarActions = () => (
  <SidebarFooter className="flex-row items-center justify-between">
    <div className="flex items-center gap-related">
      <Button
        href="https://github.com/erbium-app/erbium-ui"
        target="_blank"
        rel="noopener noreferrer"
        size="icon"
        variant="ghost"
        aria-label="Erbium UI on GitHub"
      >
        <Icon name="github" />
      </Button>
      {releases.version !== null && (
        <Link
          to="/docs/$"
          params={{ _splat: "changelog" }}
          className="inline-flex min-h-8 items-center rounded-md px-1 text-metadata text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          v{releases.version}
          <span className="sr-only"> changelog</span>
        </Link>
      )}
    </div>
    <ThemeToggle />
  </SidebarFooter>
);

// Inside the shell, so opening search from the mobile drawer also closes the drawer.
const SearchTrigger = ({ onOpenSearch }: { onOpenSearch: () => void }) => {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <Button
      variant="outline"
      onClick={() => {
        setOpenMobile(false);
        onOpenSearch();
      }}
      className="w-full justify-start text-muted-foreground"
    >
      <Icon name="search-01" />
      <span className="min-w-0 flex-1 truncate text-start">
        Search documentation…
      </span>
      {!isMobile && <Kbd hotkey="Mod+K" />}
    </Button>
  );
};

const searchGroups = navigationGroups.map((group) => ({
  items: group.items.map((page) => ({ ...page, label: page.title })),
  label: group.title,
}));

// The dialog suspends the page's hotkeys while it is open, so the shortcut that opened
// it is registered again inside it to close it.
const CloseSearchHotkey = ({ onClose }: { onClose: () => void }) => {
  useHotkey("Mod+K", onClose, { requireReset: true });

  return null;
};

const Search = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const router = useRouter();

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search documentation"
      description="Find a component, guide, hook, or foundation."
      className="sm:max-w-xl"
    >
      <CloseSearchHotkey
        onClose={() => {
          onOpenChange(false);
        }}
      />
      <Command
        items={searchGroups}
        itemToStringValue={(item) =>
          `${item.title} ${item.section} ${item.description}`
        }
      >
        <CommandInput
          aria-label="Search documentation"
          placeholder="Search documentation…"
        />
        <CommandEmpty>No matching documentation.</CommandEmpty>
        <CommandList>
          {(group: (typeof searchGroups)[number]) => (
            <CommandGroup key={group.label} items={group.items}>
              <CommandGroupLabel>{group.label}</CommandGroupLabel>
              <CommandCollection>
                {(item: (typeof searchGroups)[number]["items"][number]) => (
                  <CommandItem
                    key={item.href}
                    value={item}
                    onClick={() => {
                      onOpenChange(false);
                      void router.navigate({ to: item.href });
                    }}
                  >
                    <span>{item.title}</span>
                  </CommandItem>
                )}
              </CommandCollection>
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
};

/*
 * The documentation site's frame: the app shell with a sidebar that never collapses, so the navigation
 * neither collapses nor resizes on desktop and becomes a drawer on mobile. Pages render inside
 * the shell's scrolling content region, under a header that carries the breadcrumb trail.
 */
export const Shell = ({ children }: { children: ReactNode }) => {
  const [searchOpen, setSearchOpen] = useState(false);
  useHotkey(
    "Mod+K",
    () => {
      setSearchOpen((open) => !open);
    },
    { requireReset: true }
  );

  const openSearch = () => {
    setSearchOpen(true);
  };

  return (
    <>
      {/* oxlint-disable-next-line erbium-controls/use-component -- the skip link must work before the router hydrates */}
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <AppShell scroll="page" storageKey={null} className="docs-shell">
        <SidebarPanel
          variant="inset"
          collapsible="none"
          className="docs-sidebar"
        >
          <SidebarHeader>
            <Brand />
            <SearchTrigger onOpenSearch={openSearch} />
          </SidebarHeader>
          <Navigation />
          <SidebarActions />
        </SidebarPanel>
        <SidebarInset>
          {/* No header: pages carry their own title. On mobile, where the sidebar is a
              drawer, a bar keeps the brand and the drawer's trigger. */}
          <div className="flex h-(--sidebar-header-height) shrink-0 items-center justify-between px-2 pt-(--sidebar-inset-gap) md:hidden">
            <Brand />
            <SidebarTrigger size="icon" />
          </div>
          <AppShellContent className="flex flex-col">
            {children}
          </AppShellContent>
        </SidebarInset>
      </AppShell>
      <Search open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
};
