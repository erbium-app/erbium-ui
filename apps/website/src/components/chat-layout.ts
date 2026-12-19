import { normalizeWorkspaceModel } from "@erbium/ui/components/workspace";
import type {
  TabNode,
  TabsetNode,
  WorkspaceModel,
  WorkspaceModelInput,
} from "@erbium/ui/components/workspace";

/*
 * The tabs and panes of the chat workspace. A tab's id is its chat's id, so a draft keeps its tab,
 * and its mounted chat, once the server lists it. The layout is kept in this browser.
 */

export interface ChatTabData {
  /** Opened as a new chat, with nothing on the server yet. */
  draft?: boolean;
  /** The draft's first prompt was sent, so it is no longer the next new chat. */
  sent?: boolean;
  /** Stands in for an open chat while it is dragged from the sidebar; see `dragChat`. */
  placeholderFor?: string;
}

type ChatTab = TabNode<ChatTabData>;

const storageKey = "erbium-chat-layout";

export const emptyLayout: WorkspaceModelInput<ChatTabData> = {
  version: 1,
  root: { type: "tabset", id: "main", tabs: [] },
};

export const draftTab = (): ChatTab => ({
  id: crypto.randomUUID(),
  data: { draft: true },
});

export const panesOf = (
  model: WorkspaceModel<ChatTabData>
): TabsetNode<ChatTabData>[] => {
  const nodes = [model.root];
  const panes: TabsetNode<ChatTabData>[] = [];

  for (const node of nodes) {
    if (node.type === "split") {
      nodes.push(...node.children);
    } else {
      panes.push(node);
    }
  }

  return panes;
};

/** The pane at the start side: the first one, however deeply its splits nest. */
export const firstPaneOf = (
  node: WorkspaceModelInput<ChatTabData>["root"]
): { id?: string } | undefined => {
  if (node.type === "tabset") {
    return node;
  }

  const [first] = node.children;

  return first === undefined ? undefined : firstPaneOf(first);
};

export const selectedTabOf = (pane: TabsetNode<ChatTabData>) =>
  pane.tabs.find((tab) => tab.id === pane.selectedId);

export const findTab = (model: WorkspaceModel<ChatTabData>, id: string) =>
  panesOf(model)
    .flatMap((pane) => pane.tabs)
    .find((tab) => tab.id === id);

/** A draft the server doesn't list, so its page is "/" rather than a chat's. */
export const isDraft = (tab: ChatTab, listed: ReadonlySet<string>) =>
  tab.data.draft === true && !listed.has(tab.id);

/** The draft that a new chat opens. */
export const isNextDraft = (tab: ChatTab, listed: ReadonlySet<string>) =>
  isDraft(tab, listed) && tab.data.sent !== true;

export const saveLayout = (model: WorkspaceModel<ChatTabData>) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(model));
  } catch {
    // Storage is full or turned off; the layout lasts as long as the page.
  }
};

/** The saved layout, without the tabs of chats that are gone or were never sent. */
export const readLayout = (listed: ReadonlySet<string>) => {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? "null"
    );

    return normalizeWorkspaceModel<ChatTabData>(saved, {
      mapTab: (tab) => (listed.has(tab.id) ? tab : null),
    });
  } catch {
    return null;
  }
};
