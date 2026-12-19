import { useDirection } from "@erbium/ui/components/direction";
import {
  maxPanes,
  panesOf,
  WorkspaceDragTitle,
} from "@erbium/ui/components/workspace";
import type { WorkspaceImperativeHandle } from "@erbium/ui/components/workspace";
import { useRouter } from "@tanstack/react-router";
import { createContext, use } from "react";
import type { PointerEvent, RefObject } from "react";

import { findTab } from "@/components/chat-layout";
import type { ChatTabData } from "@/components/chat-layout";

/*
 * How the sidebar, outside the workspace, opens chats in it. Without tabs, on phones and before
 * hydration, the sidebar's links navigate and there is nothing more to do.
 */

interface ChatWorkspaceHandle {
  /** Whether chats open as tabs. */
  tabbed: boolean;
  workspaceRef: RefObject<WorkspaceImperativeHandle<ChatTabData> | null>;
}

export const ChatWorkspaceContext = createContext<ChatWorkspaceHandle | null>(
  null
);

export const useChatWorkspace = () => use(ChatWorkspaceContext);

export const useOpenChat = () => {
  const handle = useChatWorkspace();
  const router = useRouter();
  const direction = useDirection();

  // The workspace selects the chat the URL names, in whichever pane holds it.
  const show = async (chatId: string) => {
    await router.navigate({ params: { chatId }, to: "/chats/$chatId" });
  };

  const openToSide = async (chatId: string) => {
    const workspace = handle?.workspaceRef.current;

    if (!workspace) {
      return;
    }

    const model = workspace.getModel();
    const panes = panesOf(model);

    const pane =
      panes.find(({ id }) => id === workspace.getActiveTabsetId()) ?? panes[0];

    if (pane !== undefined) {
      // With both panes open, the side is the other one.
      const other =
        panes.length < maxPanes
          ? undefined
          : panes.find(({ id }) => id !== pane.id);

      const target =
        other === undefined
          ? ({
              tabsetId: pane.id,
              region: direction === "rtl" ? "left" : "right",
            } as const)
          : ({ tabsetId: other.id, region: "center" } as const);

      if (findTab(model, chatId) === undefined) {
        workspace.addTab({ id: chatId, data: {} }, { target });
      } else {
        workspace.moveTab(chatId, target);
      }
    }

    await show(chatId);
  };

  /** Drags a chat's row into the panes. Mouse only, so that a touch still scrolls the list. */
  const dragChat = async (
    event: PointerEvent,
    chatId: string,
    title: string
  ) => {
    const workspace = handle?.workspaceRef.current;

    if (!workspace || event.pointerType !== "mouse" || event.button !== 0) {
      return;
    }

    // The workspace refuses a second tab for an open chat, so a stand-in finds the drop.
    const open = findTab(workspace.getModel(), chatId) !== undefined;
    const id = open ? `open:${chatId}` : chatId;

    const result = await workspace.startExternalDrag(event, {
      preview: <WorkspaceDragTitle>{title}</WorkspaceDragTitle>,
      tab: { id, data: open ? { placeholderFor: chatId } : {} },
    });

    if (result === null) {
      return;
    }

    if (open) {
      // Without the stand-in the model is as it was, so the same target takes the open tab.
      workspace.closeTab(id);
      workspace.moveTab(chatId, result.target);
    }

    await show(chatId);
  };

  return { tabbed: handle?.tabbed === true, openToSide, dragChat };
};
