import {
  AppShell,
  AppShellActions,
  AppShellBreadcrumbs,
  AppShellContent,
  AppShellHeader,
  readAppShellSidebar,
} from "@erbium/ui/blocks/app-shell";
import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import { ThemeToggle } from "@erbium/ui/blocks/theme-toggle";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import type { LogoLoaderHandle } from "@erbium/ui/components/logo-loader";
import { MenuItem, MenuLinkItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarItemMenu,
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRail,
  SidebarSection,
  SidebarSectionContent,
  SidebarSectionTrigger,
} from "@erbium/ui/components/sidebar";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { useRef } from "react";

import { ChatPreview } from "@/components/chat-preview";
import { callApi } from "@/http/client";

// Navigations that resolve faster than this never move the logo.
const navigationIndicatorDelay = 150;

const Brand = () => {
  const logo = useRef<LogoLoaderHandle>(null);
  const navigating = useRouterPending();

  return (
    <Link
      to="/"
      className="inline-flex items-center gap-related text-subtitle font-semibold text-foreground"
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

// The absolute address, read on click: the page's origin is unknown while rendering on the
// server, and CopyButton reads a value computed late through a function returning a promise.
// oxlint-disable-next-line eslint/require-await -- the address is ready at once; only the signature is async.
const copyLink = (href: string) => async () =>
  new URL(href, location.href).href;

interface ChatRowProps {
  chat: { id: string; title: string; updatedAt: number };
}

/*
 * A chat in the list. Resting on it previews the whole chat beside the sidebar. Its ⋯ menu and
 * its context menu offer the same actions.
 */
const ChatRow = ({ chat }: ChatRowProps) => {
  const href = `/chats/${chat.id}`;

  return (
    <SidebarItem value={chat.id}>
      <SidebarItemLink to="/chats/$chatId" params={{ chatId: chat.id }}>
        <SidebarItemLabel>{chat.title}</SidebarItemLabel>
      </SidebarItemLink>
      <SidebarItemPreview className="flex h-96 w-80 flex-col overflow-hidden p-0">
        <ChatPreview chat={chat} />
      </SidebarItemPreview>
      <SidebarItemMenu>
        <MenuList>
          <MenuLinkItem href={href} target="_blank" rel="noreferrer">
            <Icon name="external-link" aria-hidden="true" />
            Open in new tab
          </MenuLinkItem>
          <CopyButton value={copyLink(href)} render={<MenuItem />}>
            <CopyButtonIcon />
            Copy link
          </CopyButton>
        </MenuList>
      </SidebarItemMenu>
    </SidebarItem>
  );
};

/* The sidebar: the brand, the chat list, the theme toggle, and the rail that resizes it. */
const Sidebar = () => {
  const { chats } = Route.useLoaderData();

  return (
    <SidebarPanel variant="inset">
      <SidebarHeader>
        <Brand />
      </SidebarHeader>
      <SidebarNav label="Chats">
        <SidebarSection>
          <SidebarList>
            <SidebarItem>
              <SidebarItemLink to="/" activeOptions={{ exact: true }}>
                <Icon name="plus" />
                <SidebarItemLabel>New chat</SidebarItemLabel>
              </SidebarItemLink>
            </SidebarItem>
          </SidebarList>
        </SidebarSection>
        {chats.length > 0 && (
          <SidebarSection>
            <SidebarSectionTrigger>Recent</SidebarSectionTrigger>
            <SidebarSectionContent>
              <SidebarList>
                {chats.map((chat) => (
                  <ChatRow key={chat.id} chat={chat} />
                ))}
              </SidebarList>
            </SidebarSectionContent>
          </SidebarSection>
        )}
      </SidebarNav>
      <SidebarFooter className="flex-row items-center justify-end">
        <ThemeToggle />
      </SidebarFooter>
      <SidebarRail />
    </SidebarPanel>
  );
};

/*
 * The application frame: the sidebar, and a surface whose header shows the route trail. Only
 * the content region scrolls, so pages such as a chat can pin their own composer to the bottom.
 */
const AppLayout = () => {
  const { sidebar } = Route.useLoaderData();

  return (
    <AppShell sidebar={sidebar}>
      <Sidebar />
      <SidebarInset>
        <AppShellHeader>
          <AppShellBreadcrumbs />
          <AppShellActions />
        </AppShellHeader>
        <AppShellContent className="flex flex-col">
          <Outlet />
        </AppShellContent>
      </SidebarInset>
    </AppShell>
  );
};

// The saved sidebar, read from the request on the server so the first paint has its width.
const readSidebar = createIsomorphicFn()
  .server(() => readAppShellSidebar(getRequestHeader("cookie") ?? ""))
  .client(() => readAppShellSidebar(document.cookie));

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  loader: async () => ({
    sidebar: readSidebar(),
    chats: await callApi((api) => api.chats.list()),
  }),
});
