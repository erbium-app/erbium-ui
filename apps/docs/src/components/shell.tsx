import { AppShell, AppShellContent } from "@erbium/ui/blocks/app-shell";
import { ThemeToggle } from "@erbium/ui/blocks/theme-toggle";
import { Button } from "@erbium/ui/components/button";
import { CardDescription, CardTitle } from "@erbium/ui/components/card";
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandItem,
} from "@erbium/ui/components/command";
import { DrawerIndent, DrawerProvider } from "@erbium/ui/components/drawer";
import { Icon } from "@erbium/ui/components/icon";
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
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarSection,
  SidebarSectionLabel,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import { Toaster } from "@erbium/ui/components/toast";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { releases } from "virtual:docs-catalog";

import {
  isNativeRoute,
  nativeHome,
  nativeNavigationGroups,
  navigationGroups,
} from "@/content/catalog";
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

type NavigationPage = (
  | (typeof nativeNavigationGroups)[number]
  | (typeof navigationGroups)[number]
)["items"][number];

/** Whether the page belongs to the React Native documentation, which has its own sidebar. */
const useIsNative = () =>
  useLocation({ select: ({ pathname }) => isNativeRoute(pathname) });

/** The other platform's documentation. A page's own switch leads to the same component there. */
const PlatformSwitch = () => {
  const isNative = useIsNative();

  const platforms = [
    { current: !isNative, title: "Web", to: "/" },
    { current: isNative, title: "React Native", to: nativeHome },
  ];

  return (
    <nav aria-label="Platform" className="grid grid-cols-2 gap-related">
      {platforms.map(({ current, title, to }) => (
        <Button
          key={to}
          to={to}
          aria-current={current ? "true" : undefined}
          size="sm"
          variant={current ? "secondary" : "ghost"}
        >
          {title}
        </Button>
      ))}
    </nav>
  );
};

const DocumentationNavLink = ({
  page,
  recentlyUpdated,
}: {
  page: NavigationPage;
  recentlyUpdated: boolean;
}) => {
  const hasPreview = "hasShowcase" in page && page.description.trim() !== "";

  return (
    <SidebarItem>
      <SidebarItemLink to={page.href} activeOptions={exactPageMatch}>
        <SidebarItemLabel>{page.title}</SidebarItemLabel>
      </SidebarItemLink>
      {hasPreview && (
        <SidebarItemPreview className="grid w-72 gap-related overflow-hidden motion-reduce:animate-none">
          {page.hasShowcase && <SidebarShowcase path={page.href} />}
          <div className="grid gap-tight">
            <CardTitle>{page.title}</CardTitle>
            <CardDescription>{page.description}</CardDescription>
          </div>
        </SidebarItemPreview>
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

  const groups = useIsNative() ? nativeNavigationGroups : navigationGroups;

  return (
    <SidebarNav label="Documentation">
      {groups.map((group) => (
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

const SidebarActions = () => {
  const isNative = useIsNative();

  return (
    <SidebarFooter className="flex-row items-center justify-between">
      <div className="flex items-center gap-related">
        <Button
          href="https://github.com/erbium-app/erbium-ui"
          size="icon"
          variant="ghost"
          aria-label="Erbium UI on GitHub"
        >
          <Icon name="github" />
        </Button>
        <Link
          to="/docs/$"
          params={{ _splat: isNative ? "native/changelog" : "changelog" }}
          className="inline-flex min-h-8 items-center rounded-md px-1 text-metadata text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          v{isNative ? releases.nativeVersion : releases.version}
          <span className="sr-only"> changelog</span>
        </Link>
      </div>
      <ThemeToggle />
    </SidebarFooter>
  );
};

const searchable = (
  groups: readonly { items: readonly NavigationPage[]; title: string }[]
) =>
  groups.map((group) => ({
    items: group.items.map(({ description, href, section, title }) => ({
      label: title,
      description,
      href,
      section,
      title,
    })),
    label: group.title,
  }));

const searchGroups = searchable(navigationGroups);
const nativeSearchGroups = searchable(nativeNavigationGroups);

// The search palette: a page per item, filtered by title, section, and description.
const SearchPanel = () => {
  const router = useRouter();

  return (
    <CommandDialogPanel
      title="Search documentation"
      description="Find a component, guide, hook, or foundation."
      className="sm:max-w-xl"
    >
      <Command
        items={useIsNative() ? nativeSearchGroups : searchGroups}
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
    </CommandDialogPanel>
  );
};

/*
 * The documentation site's frame: the app shell with a sidebar that never collapses, so the navigation
 * neither collapses nor resizes on desktop and becomes a drawer on mobile. The document scrolls
 * and pages carry their own titles. The root route renders every page, Not found included,
 * inside this frame, so it also mounts the app-wide drawer indent and toaster.
 */
export const Shell = ({ children }: { children: ReactNode }) => (
  <DrawerProvider>
    {/* oxlint-disable-next-line erbium-controls/use-component -- the skip link must work before the router hydrates */}
    <a href="#main-content" className="skip-link">
      Skip to content
    </a>
    {/* Search wraps the frame, so the sidebar's trigger and Mod+K open the same palette. */}
    <CommandDialog>
      <DrawerIndent>
        <AppShell scroll="page" className="docs-shell">
          <SidebarPanel
            variant="inset"
            collapsible="none"
            className="docs-sidebar"
          >
            <SidebarHeader>
              <Brand />
              <PlatformSwitch />
              <CommandDialogTrigger
                render={
                  <Button
                    variant="outline"
                    className="w-full justify-start text-muted-foreground"
                  />
                }
              >
                <Icon name="search-01" />
                <span className="min-w-0 flex-1 truncate text-start">
                  Search documentation…
                </span>
                {/* Touch screens have no keyboard to press it on. */}
                <CommandDialogShortcut className="pointer-coarse:hidden" />
              </CommandDialogTrigger>
            </SidebarHeader>
            <Navigation />
            <SidebarActions />
          </SidebarPanel>
          <SidebarInset>
            {/* No header: pages carry their own title. On mobile, where the sidebar is a
              drawer, a bar keeps the brand and the drawer's trigger. */}
            <div className="flex h-(--sidebar-header-height) shrink-0 items-center justify-between px-(--docs-page-padding-inline) md:hidden">
              <Brand />
              <SidebarTrigger size="icon" />
            </div>
            <AppShellContent className="flex flex-col">
              {children}
            </AppShellContent>
          </SidebarInset>
        </AppShell>
      </DrawerIndent>
      <SearchPanel />
    </CommandDialog>
    <Toaster />
  </DrawerProvider>
);
