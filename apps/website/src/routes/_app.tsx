import {
  AppShell,
  AppShellActions,
  AppShellBreadcrumbs,
  AppShellContent,
  AppShellHeader,
  AppShellNav,
  AppShellNavLink,
  AppShellNavSection,
  AppShellSidebar,
  AppShellSidebarFooter,
  AppShellSidebarHeader,
  AppShellSurface,
} from "@erbium/ui/blocks/app-shell";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import type { LogoLoaderHandle } from "@erbium/ui/components/logo-loader";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useRef } from "react";

import { ThemeToggle } from "@/components/theme";
import { callApi } from "@/http/client";
import {
  readSidebarPreferences,
  saveSidebarPreferences,
} from "@/shell/sidebar-preferences";

// Navigations that resolve faster than this never move the logo.
const navigationIndicatorDelay = 150;

const Brand = () => {
  const logo = useRef<LogoLoaderHandle>(null);
  const navigating = useRouterPending();

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-related px-2 text-subtitle font-semibold text-foreground"
      aria-label="Erbium home"
      onPointerEnter={() => logo.current?.replay()}
    >
      {/* The logo doubles as the navigation indicator. */}
      <LogoLoader
        ref={logo}
        loading={navigating}
        delay={navigationIndicatorDelay}
      />
      <span aria-hidden="true">Erbium</span>
    </Link>
  );
};

const Navigation = () => {
  const { chats } = Route.useLoaderData();

  return (
    <AppShellNav label="Chats">
      <AppShellNavSection>
        <AppShellNavLink
          to="/"
          activeOptions={{ exact: true }}
          icon={<Icon name="plus" />}
          label="New chat"
        />
      </AppShellNavSection>
      {chats.length > 0 && (
        <AppShellNavSection label="Recent">
          {chats.map((chat) => (
            <AppShellNavLink
              key={chat.id}
              to="/chats/$chatId"
              params={{ chatId: chat.id }}
              label={chat.title}
            />
          ))}
        </AppShellNavSection>
      )}
    </AppShellNav>
  );
};

/*
 * The application frame: a resizable sidebar with the chat list, and a surface whose header
 * shows the route trail. Only the content region scrolls, so pages such as a chat can pin their
 * own composer to the bottom.
 */
const AppLayout = () => {
  const { sidebar } = Route.useLoaderData();

  return (
    <AppShell
      storageKey={sidebar === undefined ? "erbium-app-shell" : null}
      className="[--sidebar-width:var(--agenta-legacy-sidebar-width,16rem)]"
      initialSidebarState={sidebar}
      onSidebarStateChange={saveSidebarPreferences}
    >
      <AppShellSidebar>
        <AppShellSidebarHeader className="pt-3">
          <Brand />
        </AppShellSidebarHeader>
        <Navigation />
        <AppShellSidebarFooter className="flex-row items-center justify-end">
          <ThemeToggle />
        </AppShellSidebarFooter>
      </AppShellSidebar>
      <AppShellSurface>
        <AppShellHeader>
          <AppShellBreadcrumbs />
          <AppShellActions />
        </AppShellHeader>
        <AppShellContent className="flex flex-col">
          <Outlet />
        </AppShellContent>
      </AppShellSurface>
    </AppShell>
  );
};

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  loader: async () => ({
    sidebar: readSidebarPreferences(),
    chats: await callApi((api) => api.chats.list()),
  }),
});
