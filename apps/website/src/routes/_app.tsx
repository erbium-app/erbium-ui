import {
  AppShell,
  AppShellActions,
  AppShellContent,
  AppShellHeader,
} from "@erbium/ui/blocks/app-shell";
import { CopyMenuItem } from "@erbium/ui/blocks/copy-button";
import { Icon } from "@erbium/ui/components/icon";
import { MenuLinkItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarBack,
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
  SidebarSectionLabel,
  SidebarSectionTrigger,
  SidebarView,
  SidebarViews,
} from "@erbium/ui/components/sidebar";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useMatch,
} from "@tanstack/react-router";
import { useEffect } from "react";

import { AppHeader } from "@/components/app-header";
import { useChatTitle, useSidebarChats } from "@/components/chat-list";
import type { SidebarChat } from "@/components/chat-list";
import { ChatPreview } from "@/components/chat-preview";
import { ChatTitle } from "@/components/chat-title";
import { UserMenu } from "@/components/user-menu";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import { callApi } from "@/http/client";
import {
  readLastWorkspace,
  readSidebarCookies,
  saveLastWorkspace,
  saveSidebarOpen,
  saveSidebarWidth,
} from "@/shell/sidebar-cookies";
import type { Account, WorkspaceWithOrganization } from "@/workspaces/schema";

/*
 * A chat in the list. Resting on it previews the whole chat beside the sidebar. Its ⋯ menu and
 * its context menu offer the same actions. A chat still starting is the same row with nothing to
 * open yet, so it arrives once and then comes alive in place.
 */
const ChatRow = ({
  chat,
  workspaceSlug,
}: {
  chat: SidebarChat;
  workspaceSlug: string;
}) => {
  const href = `/w/${workspaceSlug}/chats/${chat.id}`;
  const title = useChatTitle(chat);

  return (
    <SidebarItem value={chat.id}>
      <SidebarItemLink
        to="/w/$workspaceSlug/chats/$chatId"
        params={{ chatId: chat.id, workspaceSlug }}
        disabled={chat.starting}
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

// The absolute address, read on click: the page's origin is unknown while rendering on the
// server, and CopyMenuItem reads a value computed late through a function returning a promise.
// oxlint-disable-next-line eslint/require-await -- the address is ready at once; only the signature is async.
const copyLink = (href: string) => async () =>
  new URL(href, location.href).href;

const sidebarViewOf = (pathname: string) => {
  const [first, , third] = pathname.split("/").filter(Boolean);

  if (first === "settings") {
    return "personal-settings";
  }

  if (first === "w" && third === "settings") {
    return "workspace-settings";
  }

  return "app";
};

const selectSidebarView = (location: { pathname: string }) =>
  sidebarViewOf(location.pathname);

// Headers live inside SidebarView, so repeat the header band rules SidebarHeader applies to the
// panel's direct first child. That keeps the row level with the page header beside it.
const viewHeaderClassName =
  "grid-rows-[minmax(var(--sidebar-header-height),auto)] items-center pt-0";

const AppNavigation = ({
  workspace,
  chats,
}: {
  workspace: WorkspaceWithOrganization;
  chats: readonly SidebarChat[];
}) => (
  <SidebarNav label="Chats" scrollRestorationId="workspace-chats-nav">
    <SidebarSection>
      <SidebarList>
        <SidebarItem>
          <SidebarItemLink
            to="/w/$workspaceSlug"
            params={{ workspaceSlug: workspace.slug }}
            activeOptions={{ exact: true }}
          >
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
              <ChatRow
                key={chat.id}
                chat={chat}
                workspaceSlug={workspace.slug}
              />
            ))}
          </SidebarList>
        </SidebarSectionContent>
      </SidebarSection>
    )}
  </SidebarNav>
);

const WorkspaceSettingsNavigation = ({
  workspace,
}: {
  workspace: WorkspaceWithOrganization;
}) => (
  <>
    <SidebarHeader className={viewHeaderClassName}>
      <SidebarBack
        to="/w/$workspaceSlug"
        params={{ workspaceSlug: workspace.slug }}
      >
        Back to workspace
      </SidebarBack>
    </SidebarHeader>
    <SidebarNav
      label="Workspace settings"
      scrollRestorationId="workspace-settings-nav"
    >
      <SidebarSection>
        <SidebarSectionLabel>{workspace.name}</SidebarSectionLabel>
        <SidebarList>
          <SidebarItem>
            <SidebarItemLink
              to="/w/$workspaceSlug/settings/general"
              params={{ workspaceSlug: workspace.slug }}
            >
              <Icon name="settings-01" />
              <SidebarItemLabel>General</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
          <SidebarItem>
            <SidebarItemLink
              to="/w/$workspaceSlug/settings/members"
              params={{ workspaceSlug: workspace.slug }}
            >
              <Icon name="user" />
              <SidebarItemLabel>Members</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
        </SidebarList>
      </SidebarSection>
    </SidebarNav>
  </>
);

const PersonalSettingsNavigation = ({ backSlug }: { backSlug: string }) => (
  <>
    <SidebarHeader className={viewHeaderClassName}>
      <SidebarBack to="/w/$workspaceSlug" params={{ workspaceSlug: backSlug }}>
        Back to workspace
      </SidebarBack>
    </SidebarHeader>
    <SidebarNav
      label="Personal settings"
      scrollRestorationId="personal-settings-nav"
    >
      <SidebarSection>
        <SidebarSectionLabel>Personal</SidebarSectionLabel>
        <SidebarList>
          <SidebarItem>
            <SidebarItemLink to="/settings/profile">
              <Icon name="user" />
              <SidebarItemLabel>Profile</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
          <SidebarItem>
            <SidebarItemLink to="/settings/appearance">
              <Icon name="sun-01" />
              <SidebarItemLabel>Appearance</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
        </SidebarList>
      </SidebarSection>
    </SidebarNav>
  </>
);

/* The sidebar: workspace switcher, chat list and personal menu, swapping to settings views. */
const Sidebar = ({
  account,
  workspace,
  chats,
  lastWorkspaceSlug,
}: {
  account: Account;
  workspace: WorkspaceWithOrganization | undefined;
  chats: readonly SidebarChat[];
  lastWorkspaceSlug: string | undefined;
}) => {
  const view = useLocation({ select: selectSidebarView });
  const listed = useSidebarChats(chats, workspace?.slug ?? "");

  const personalBackSlug =
    lastWorkspaceSlug ?? account.workspaces[0]?.slug ?? "";

  return (
    <SidebarPanel variant="inset">
      <SidebarViews value={view}>
        <SidebarView value="app">
          {workspace === undefined ? null : (
            <>
              <SidebarHeader className={viewHeaderClassName}>
                <WorkspaceSwitcher
                  organizations={account.organizations}
                  workspace={workspace}
                  workspaces={account.workspaces}
                />
              </SidebarHeader>
              <AppNavigation workspace={workspace} chats={listed} />
            </>
          )}
        </SidebarView>
        <SidebarView value="workspace-settings">
          {workspace === undefined ? null : (
            <WorkspaceSettingsNavigation workspace={workspace} />
          )}
        </SidebarView>
        <SidebarView value="personal-settings">
          {personalBackSlug === "" ? null : (
            <PersonalSettingsNavigation backSlug={personalBackSlug} />
          )}
        </SidebarView>
      </SidebarViews>
      <SidebarFooter>
        <UserMenu user={account.user} />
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
  const { sidebar, account, lastWorkspaceSlug } = Route.useLoaderData();

  const workspaceMatch = useMatch({
    from: "/_app/w/$workspaceSlug",
    shouldThrow: false,
  });

  const workspaceData = workspaceMatch?.loaderData;
  const workspace = workspaceData?.workspace;
  const workspaceSlug = workspace?.slug;
  const chats = workspaceData?.chats ?? [];

  useEffect(() => {
    if (workspaceSlug !== undefined) {
      saveLastWorkspace(workspaceSlug);
    }
  }, [workspaceSlug]);

  return (
    <AppShell
      defaultOpen={sidebar.open}
      defaultWidth={sidebar.width}
      onOpenChange={saveSidebarOpen}
      onWidthChange={saveSidebarWidth}
    >
      <Sidebar
        account={account}
        workspace={workspace}
        chats={chats}
        lastWorkspaceSlug={lastWorkspaceSlug}
      />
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
    account: await callApi((api) => api.account.me()),
    lastWorkspaceSlug: readLastWorkspace(),
  }),
});
