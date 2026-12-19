import { ChipMedia } from "@erbium/ui/components/chip";
import {
  ContextMenu,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
import { SidebarTrigger } from "@erbium/ui/components/sidebar";
import {
  useParentWorkspace,
  Workspace,
  WorkspaceDragTitle,
  WorkspaceTab,
  WorkspaceTabClose,
  WorkspaceTabCloseItem,
  WorkspaceTabCloseOthersItem,
  WorkspaceTabMenuContent,
  WorkspaceTabMoveToSideItem,
  WorkspaceTabRenameItem,
  WorkspaceTabTitle,
  WorkspaceTabTrigger,
} from "@erbium/ui/components/workspace";
import type {
  TabNode,
  WorkspaceImperativeHandle,
  WorkspaceProps,
} from "@erbium/ui/components/workspace";
import { useParams, useRouter, useRouterState } from "@tanstack/react-router";
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from "react";
import type { RefObject } from "react";

import {
  draftTab,
  findTab,
  isDraft,
  isNextDraft,
  panesOf,
  openingLayout,
  saveLayout,
  selectedTabOf,
} from "@/components/chat-layout";
import type { ChatTabData } from "@/components/chat-layout";
import { useChatTitle } from "@/components/chat-list";
import type { ListedChat } from "@/components/chat-list";
import { ChatSurface } from "@/components/chat-surface";

/*
 * Chats as tabs in panes side by side. The URL names the chat of the pane in use: following a
 * link opens or selects its tab, and choosing a tab or working in a pane navigates to it.
 */

/* Context, so the render functions stay stable and a page renders only for its own tab. */
const ListedChats = createContext<readonly ListedChat[]>([]);

const useTabTitle = (tab: TabNode<ChatTabData>) => {
  const chat = use(ListedChats).find(({ id }) => id === tab.id);

  const title = useChatTitle(
    chat ?? { id: tab.id, title: "", updatedAt: 0, starting: true }
  );

  return tab.title ?? (title === "" ? "New chat" : title);
};

const ChatTab = ({
  tab,
  tabProps,
}: {
  tab: TabNode<ChatTabData>;
  tabProps: React.ComponentProps<typeof WorkspaceTabTrigger>;
}) => {
  const title = useTabTitle(tab);

  return (
    <WorkspaceTab tab={tab} fallbackTitle={title}>
      <ContextMenu>
        <ContextMenuTrigger render={<WorkspaceTabTrigger {...tabProps} />}>
          <ChipMedia>
            <Icon name="app-window" />
          </ChipMedia>
          <WorkspaceTabTitle />
          <WorkspaceTabClose aria-label={`Close ${title}`} />
        </ContextMenuTrigger>
        <WorkspaceTabMenuContent>
          <WorkspaceTabRenameItem />
          <WorkspaceTabMoveToSideItem />
          <WorkspaceTabCloseItem />
          <WorkspaceTabCloseOthersItem />
        </WorkspaceTabMenuContent>
      </ContextMenu>
    </WorkspaceTab>
  );
};

const ChatPage = ({ tab }: { tab: TabNode<ChatTabData> }) => {
  const listed = use(ListedChats);
  // Only the new chat that "/" names takes focus: one in another pane would take the URL with it.
  const { chatId } = useParams({ strict: false });
  const workspace = useParentWorkspace<ChatTabData>();

  // The stand-in of a dragged row holds no chat.
  if (tab.data.placeholderFor !== undefined) {
    return null;
  }

  return (
    <div className="flex size-full flex-col">
      <ChatSurface
        threadId={tab.id}
        autoFocus={chatId === undefined}
        draft={
          tab.data.draft === true && !listed.some(({ id }) => id === tab.id)
        }
        onSend={() => {
          workspace?.updateTab(tab.id, { data: { ...tab.data, sent: true } });
        }}
      />
    </div>
  );
};

const DragTitle = ({ tab }: { tab: TabNode<ChatTabData> }) => (
  <WorkspaceDragTitle>{useTabTitle(tab)}</WorkspaceDragTitle>
);

const renderTab: WorkspaceProps<ChatTabData>["renderTab"] = (tab, tabProps) => (
  <ChatTab tab={tab} tabProps={tabProps} />
);

const renderTabContent = (tab: TabNode<ChatTabData>) => <ChatPage tab={tab} />;

const renderDragPreview = (tab: TabNode<ChatTabData>) => (
  <DragTitle tab={tab} />
);

// The strips stand where the shell's header would, at its height, with the sidebar's button.
const classNames = { header: "min-h-(--app-shell-header-height)" };
const sidebarTrigger = <SidebarTrigger />;

interface ChatWorkspaceProps {
  chats: readonly ListedChat[];
  workspaceRef: RefObject<WorkspaceImperativeHandle<ChatTabData> | null>;
}

/** Renders in the browser only: it reads the saved layout as it mounts. */
const ChatWorkspace = ({ chats, workspaceRef }: ChatWorkspaceProps) => {
  const router = useRouter();
  const { chatId } = useParams({ strict: false });

  // The visit whose chat `useParams` names: a new location precedes its params.
  const visit = useRouterState({
    select: (state) => state.resolvedLocation?.state.__TSR_key,
  });

  const listed = useMemo(() => new Set(chats.map(({ id }) => id)), [chats]);
  // oxlint-disable-next-line react/hook-use-state -- read once, as the workspace mounts.
  const [initialLayout] = useState(() => openingLayout(listed, chatId));

  // Kept from the start, so a reload finds a tab nothing has changed since.
  const saveOpeningLayout = useEffectEvent(() => {
    const workspace = workspaceRef.current;

    if (workspace) {
      saveLayout(workspace.getModel());
    }
  });

  useEffect(() => {
    saveOpeningLayout();
  }, []);

  const showUrlChat = useEffectEvent(() => {
    const workspace = workspaceRef.current;

    if (!workspace) {
      return;
    }

    const model = workspace.getModel();

    if (chatId !== undefined) {
      if (findTab(model, chatId) === undefined) {
        workspace.addTab({ id: chatId, data: {} });
      } else {
        workspace.selectTab(chatId);
      }

      return;
    }

    const panes = panesOf(model);

    const onScreen = panes.some((pane) => {
      const tab = selectedTabOf(pane);

      return tab !== undefined && isNextDraft(tab, listed);
    });

    if (onScreen) {
      return;
    }

    const draft = panes
      .flatMap((pane) => pane.tabs)
      .find((tab) => isNextDraft(tab, listed));

    if (draft) {
      workspace.selectTab(draft.id);
    } else {
      workspace.addTab(draftTab());
    }
  });

  useEffect(() => {
    showUrlChat();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- each visit, read through the event.
  }, [chatId, visit]);

  /** Navigates to the chat selected in a pane, or else in the pane last used. */
  const follow = async (paneId: string | undefined, replace = false) => {
    const workspace = workspaceRef.current;

    if (!workspace) {
      return;
    }

    const panes = panesOf(workspace.getModel());

    const pane =
      panes.find(({ id }) => id === paneId) ??
      panes.find(({ id }) => id === workspace.getActiveTabsetId()) ??
      panes[0];

    const tab = pane === undefined ? undefined : selectedTabOf(pane);

    // The last tab was closed: a new chat takes its place.
    if (!tab && router.state.location.pathname === "/") {
      workspace.addTab(draftTab());

      return;
    }

    if (tab?.data.placeholderFor !== undefined) {
      return;
    }

    if (!tab || isDraft(tab, listed)) {
      if (router.state.location.pathname !== "/") {
        await router.navigate({ to: "/", replace });
      }
    } else if (router.state.location.pathname !== `/chats/${tab.id}`) {
      await router.navigate({
        params: { chatId: tab.id },
        to: "/chats/$chatId",
        replace,
      });
    }
  };

  const followTarget = async (target: EventTarget) => {
    // Menus and dialogs are portaled outside the panes.
    const pane =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-tabset-id]")
        : null;

    if (pane) {
      await follow(pane.dataset.tabsetId);
    }
  };

  return (
    <ListedChats value={chats}>
      {/* Tab content is portaled outside the workspace's root, so only a wrapper hears it. */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- it follows the pointer and focus; keys move focus. */}
      <div
        className="contents"
        onClick={(event) => {
          // A link in a chat navigates by itself, and the sidebar's button isn't the pane's.
          if (
            !event.defaultPrevented &&
            !(
              event.target instanceof Element &&
              event.target.closest("[data-tabset-toolbar]") !== null
            )
          ) {
            void followTarget(event.target);
          }
        }}
        onFocus={(event) => {
          if (event.target.closest("[data-tab-content]") !== null) {
            void followTarget(event.target);
          }
        }}
      >
        <Workspace<ChatTabData>
          workspaceRef={workspaceRef}
          className="min-h-0 flex-1"
          defaultModel={initialLayout}
          lazyTabContent
          tabsetMinWidth="20rem"
          classNames={classNames}
          leading={sidebarTrigger}
          renderTab={renderTab}
          renderTabContent={renderTabContent}
          renderDragPreview={renderDragPreview}
          onModelChanged={(model, { reason }) => {
            saveLayout(model);

            if (reason !== "close" && reason !== "move") {
              return;
            }

            // Only when the URL's chat is no longer on screen.
            const onScreen = panesOf(model).some((pane) => {
              const tab = selectedTabOf(pane);

              return chatId === undefined
                ? tab !== undefined && isDraft(tab, listed)
                : tab?.id === chatId;
            });

            if (!onScreen) {
              void follow(undefined, reason === "close");
            }
          }}
        />
      </div>
    </ListedChats>
  );
};

export { ChatWorkspace };
