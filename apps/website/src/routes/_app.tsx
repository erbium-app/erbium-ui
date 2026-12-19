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
import { useWorkspaceRef } from "@erbium/ui/components/workspace";
import { useIsMobile } from "@erbium/ui/hooks/use-is-mobile";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useMemo, useRef, useSyncExternalStore } from "react";

import { AppHeader } from "@/components/app-header";
import type { ChatTabData } from "@/components/chat-layout";
import { useChatTitle, useSidebarChats } from "@/components/chat-list";
import type { SidebarChat } from "@/components/chat-list";
import { ChatPreview } from "@/components/chat-preview";
import { ChatTitle } from "@/components/chat-title";
import {
  ChatWorkspaceContext,
  useOpenChat,
} from "@/components/chat-workspace-handle";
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
 * its context menu offer the same actions. A chat still starting is the same row with nothing to
 * open yet, so it arrives once and then comes alive in place.
 */
const ChatRow = ({ chat }: { chat: SidebarChat }) => {
  const href = `/chats/${chat.id}`;
  const title = useChatTitle(chat);
  const { tabbed, openToSide, dragChat } = useOpenChat();

  return (
    <SidebarItem value={chat.id}>
      <SidebarItemLink
        to="/chats/$chatId"
        params={{ chatId: chat.id }}
        disabled={chat.starting}
        // The browser's own link drag would take the pointer from the workspace's.
        draggable={false}
        onPointerDown={(event) => {
          if (chat.starting !== true) {
            void dragChat(event, chat.id, title);
          }
        }}
      >
        <SidebarItemLabel>
          <ChatTitle chat={chat} />
        </SidebarItemLabel>
      </SidebarItemLink>
      <SidebarItemPreview className="flex h-96 w-80 flex-col overflow-hidden p-0">
        <ChatPreview chat={{ ...chat, title }} />
      </SidebarItemPreview>
      <SidebarItemMenu disabled={chat.starting}>
        <MenuList>
          {tabbed && (
            <MenuItem
              onClick={() => {
                void openToSide(chat.id);
              }}
            >
              <Icon name="app-window" aria-hidden="true" />
              Open to the side
            </MenuItem>
          )}
          <MenuLinkItem href={href} target="_blank" rel="noreferrer">
            <Icon name="external-link" aria-hidden="true" />
            Open in new browser tab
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
// False on the server and while hydrating, so both render the same page.
const subscribeNever = () => () => null;

const useHydrated = () =>
  useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  );

const AppLayout = () => {
  const { sidebar, chats } = Route.useLoaderData();
  const hydrated = useHydrated();
  const mobile = useIsMobile();
  const tabbed = hydrated && !mobile;
  const workspaceRef = useWorkspaceRef<ChatTabData>();

  const workspace = useMemo(
    () => ({ tabbed, workspaceRef }),
    [tabbed, workspaceRef]
  );

  return (
    <ChatWorkspaceContext value={workspace}>
      <AppShell
        defaultOpen={sidebar.open}
        defaultWidth={sidebar.width}
        onOpenChange={saveSidebarOpen}
        onWidthChange={saveSidebarWidth}
      >
        <Sidebar />
        <SidebarInset>
          {/*
           * With tabs, their strips are the header. Wide screens get tabs once the browser has the
           * saved layout; until then they show only the sidebar's button, where the strip has it.
           * Phones keep the whole header.
           */}
          {!tabbed && (
            <AppShellHeader className="md:ps-1.25 md:pb-0.5">
              <div className="contents md:hidden">
                <AppHeader chats={chats} />
                <AppShellActions />
              </div>
            </AppShellHeader>
          )}
          <AppShellContent className="flex flex-col">
            <Outlet />
          </AppShellContent>
        </SidebarInset>
      </AppShell>
    </ChatWorkspaceContext>
  );
};

export const Route = createFileRoute("/_app")({
  component: AppLayout,
  loader: async () => ({
    sidebar: readSidebarCookies(),
    chats: await callApi((api) => api.chats.list()),
  }),
});
