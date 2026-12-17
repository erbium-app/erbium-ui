import {
  AppShell,
  AppShellActions,
  AppShellContent,
  AppShellHeader,
} from "@erbium/ui/blocks/app-shell";
import { CopyMenuItem } from "@erbium/ui/blocks/copy-button";
import { ThemeToggle } from "@erbium/ui/blocks/theme-toggle";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import type { LogoLoaderHandle } from "@erbium/ui/components/logo-loader";
import { MenuLinkItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemButton,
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
import { useRef } from "react";

import { AppHeader } from "@/components/app-header";
import { useChatTitle, useSidebarChats } from "@/components/chat-list";
import type { SidebarChat } from "@/components/chat-list";
import { ChatPreview } from "@/components/chat-preview";
import { ChatTitle } from "@/components/chat-title";
import { callApi } from "@/http/client";
import {
  readSidebarCookies,
  saveSidebarOpen,
  saveSidebarWidth,
} from "@/shell/sidebar-cookies";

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
// server, and CopyMenuItem reads a value computed late through a function returning a promise.
// oxlint-disable-next-line eslint/require-await -- the address is ready at once; only the signature is async.
const copyLink = (href: string) => async () =>
  new URL(href, location.href).href;

/*
 * A chat in the list. Resting on it previews the whole chat beside the sidebar. Its ⋯ menu and
 * its context menu offer the same actions. A chat still starting holds its place with nothing to
 * open yet.
 */
const ChatRow = ({ chat }: { chat: SidebarChat }) => {
  const href = `/chats/${chat.id}`;
  const title = useChatTitle(chat);

  if (chat.starting === true) {
    return (
      <SidebarItem value={chat.id}>
        <SidebarItemButton disabled>
          <SidebarItemLabel>
            <ChatTitle chat={chat} />
          </SidebarItemLabel>
        </SidebarItemButton>
      </SidebarItem>
    );
  }

  return (
    <SidebarItem value={chat.id}>
      <SidebarItemLink to="/chats/$chatId" params={{ chatId: chat.id }}>
        <SidebarItemLabel>
          <ChatTitle chat={chat} />
        </SidebarItemLabel>
      </SidebarItemLink>
      <SidebarItemPreview className="flex h-96 w-80 flex-col overflow-hidden p-0">
        <ChatPreview chat={{ ...chat, title }} />
      </SidebarItemPreview>
      <SidebarItemMenu>
        <MenuList>
          <MenuLinkItem href={href} target="_blank" rel="noreferrer">
            <Icon name="external-link" aria-hidden="true" />
            Open in new tab
          </MenuLinkItem>
          <CopyMenuItem value={copyLink(href)}>Copy link</CopyMenuItem>
        </MenuList>
      </SidebarItemMenu>
    </SidebarItem>
  );
};

/* The sidebar: the brand, the chat list, the theme toggle, and the rail that resizes it. */
const Sidebar = () => {
  const chats = useSidebarChats(Route.useLoaderData().chats);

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
  const { sidebar, chats } = Route.useLoaderData();

  return (
    <AppShell
      defaultOpen={sidebar.open}
      defaultWidth={sidebar.width}
      onOpenChange={saveSidebarOpen}
      onWidthChange={saveSidebarWidth}
    >
      <Sidebar />
      <SidebarInset>
        <AppShellHeader>
          <AppHeader chats={chats} />
          <AppShellActions />
        </AppShellHeader>
        <AppShellContent className="flex flex-col">
          <Outlet />
        </AppShellContent>
      </SidebarInset>
    </AppShell>
  );
};

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  loader: async () => ({
    sidebar: readSidebarCookies(),
    chats: await callApi((api) => api.chats.list()),
  }),
});
