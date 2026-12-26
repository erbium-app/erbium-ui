/* oxlint-disable anti-slop/no-runtime-typeof, sonarjs/expression-complexity, react-doctor/no-fetch-in-effect -- following a title is a streaming fetch whose SSE frames are JSON at the boundary. */
import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useSyncExternalStore } from "react";

import { isTitleResult, titleRunId } from "@/chat/schema";

/*
 * What the page knows about its chats before the server's list does: a chat whose first prompt
 * was just sent, and a title still streaming in. The sidebar and the header read both.
 */

export interface ListedChat {
  id: string;
  /** Empty until the title arrives. */
  title: string;
  updatedAt: number;
}

interface SidebarChat extends ListedChat {
  /** The server has not listed it yet, so there is nothing to open. */
  starting?: boolean;
}

interface PendingChat extends SidebarChat {
  workspaceSlug: string;
}

let starting: readonly PendingChat[] = [];
let titles: ReadonlyMap<string, string> = new Map();
const followed = new Set<string>();
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const startChat = (workspaceSlug: string, id: string) => {
  if (!starting.some((chat) => chat.id === id)) {
    starting = [
      { starting: true, title: "", updatedAt: Date.now(), id, workspaceSlug },
      ...starting,
    ];
    emit();
  }
};

/** The chat is listed by the server now, or never started. */
const settleChat = (id: string) => {
  starting = starting.filter((chat) => chat.id !== id);
  emit();
};

const setTitle = (id: string, title: string) => {
  titles = new Map(titles).set(id, title);
  emit();
};

const titleRenderer = (id: string) => {
  let title = "";

  return (data: string) => {
    const event: unknown = JSON.parse(data);

    if (isTitleResult(event)) {
      setTitle(id, event.summary);

      return;
    }

    if (
      typeof event === "object" &&
      event !== null &&
      "type" in event &&
      event.type === "title.delta" &&
      "delta" in event &&
      typeof event.delta === "string"
    ) {
      title += event.delta;
      setTitle(id, title);
    }
  };
};

/** Reads a chat's title generation once per page, from its first event. */
const followTitle = async (id: string, onEnd: () => void) => {
  if (followed.has(id)) {
    return;
  }

  followed.add(id);

  try {
    const response = await fetch(
      `/api/chat?runId=${encodeURIComponent(titleRunId(id))}&offset=0`
    );

    if (!response.ok || !response.body) {
      throw new Error("The title stream is unavailable.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const receive = titleRenderer(id);
    let buffer = "";

    for (;;) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- SSE frames arrive in order.
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");

      while (boundary !== -1) {
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf("\n\n");

        const data = frame
          .split("\n")
          .filter((line) => line.startsWith("data: "))
          .map((line) => line.slice(6))
          .join("");

        if (data !== "") {
          receive(data);
        }
      }
    }
  } catch {
    // The list still gets the title the server settles on.
  }

  onEnd();
};

/** The workspace's chats, after any that are starting there. */
const useSidebarChats = (
  listed: readonly ListedChat[],
  workspaceSlug: string
) => {
  const pending = useSyncExternalStore(
    subscribe,
    () => starting,
    () => starting
  );

  return useMemo<readonly SidebarChat[]>(() => {
    const ids = new Set(listed.map((chat) => chat.id));

    const unlisted: SidebarChat[] = [];

    for (const chat of pending) {
      if (chat.workspaceSlug !== workspaceSlug || ids.has(chat.id)) {
        continue;
      }

      unlisted.push({
        id: chat.id,
        starting: chat.starting,
        title: chat.title,
        updatedAt: chat.updatedAt,
      });
    }

    return [...unlisted, ...listed];
  }, [listed, pending, workspaceSlug]);
};

/** A listed chat's title, streaming in while the server has none. Empty before its first word. */
const useTitle = ({ id, title, starting: unlisted }: SidebarChat) => {
  const router = useRouter();

  const streamed = useSyncExternalStore(
    subscribe,
    () => titles.get(id) ?? "",
    () => ""
  );

  const follows = title === "" && unlisted !== true;

  useEffect(() => {
    if (follows) {
      void followTitle(id, () => {
        void router.invalidate();
      });
    }
  }, [follows, id, router]);

  return title === "" ? streamed : title;
};

export { settleChat, startChat, useTitle, useSidebarChats };

export type { SidebarChat };
