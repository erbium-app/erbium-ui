import { AppShell, AppShellContent } from "@erbium/ui/blocks/app-shell";
import { CommandDialog } from "@erbium/ui/components/command";
import { DrawerIndent, DrawerProvider } from "@erbium/ui/components/drawer";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import type { LogoLoaderHandle } from "@erbium/ui/components/logo-loader";
import {
  SidebarHeader,
  SidebarInset,
  SidebarPanel,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import { Toaster } from "@erbium/ui/components/toast";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { useLocation } from "@tanstack/react-router";
import { useRef } from "react";
import type { ReactNode } from "react";

import { isNativeRoute } from "@/content/catalog";

import { DocumentationNavigation } from "./docs-navigation";
import { SearchPanel, SearchTrigger } from "./docs-search";
import { PlatformTabs } from "./platform-tabs";
import type { Platform } from "./platform-tabs";
import { SidebarActions } from "./sidebar-actions";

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

/** Whether the page belongs to the React Native documentation, which has its own sidebar. */
const usePlatform = (): Platform =>
  useLocation({
    select: ({ pathname }) => (isNativeRoute(pathname) ? "native" : "web"),
  });

/*
 * The documentation site's frame: the app shell with a sidebar that never collapses, so the navigation
 * neither collapses nor resizes on desktop and becomes a drawer on mobile. The document scrolls
 * and pages carry their own titles. The root route renders every page, Not found included,
 * inside this frame, so it also mounts the app-wide drawer indent and toaster.
 */
export const Shell = ({ children }: { children: ReactNode }) => {
  const platform = usePlatform();

  return (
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
                <SearchTrigger />
                <PlatformTabs platform={platform} />
              </SidebarHeader>
              {/* Keyed by platform so switching replaces the navigation instead of animating
                  unrelated rows from one platform to the other's places. */}
              <DocumentationNavigation key={platform} platform={platform} />
              <SidebarActions platform={platform} />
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
};
