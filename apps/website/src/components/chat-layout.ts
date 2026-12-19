import {
  maxPanes,
  normalizeWorkspaceModel,
} from "@erbium/ui/components/workspace";
import type {
  TabNode,
  TabsetNode,
  WorkspaceModel,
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

/*
 * Each browser tab keeps its own layout across reloads; a new one starts from the last saved.
 */
export const saveLayout = (model: WorkspaceModel<ChatTabData>) => {
  const layout = JSON.stringify(model);

  for (const storage of [() => sessionStorage, () => localStorage]) {
    try {
      storage().setItem(storageKey, layout);
    } catch {
      // Storage is full or turned off; the layout lasts as long as the page.
    }
  }
};

/* A layout saved with more panes than are allowed keeps its tabs, in the last one. */
const withinPaneLimit = (model: WorkspaceModel<ChatTabData>) => {
  const panes = panesOf(model);
  const kept = panes.slice(0, maxPanes);
  const last = kept.at(-1);

  if (panes.length <= maxPanes || last === undefined) {
    return model;
  }

  last.tabs.push(...panes.slice(maxPanes).flatMap((pane) => pane.tabs));

  return {
    ...model,
    root: {
      type: "split" as const,
      id: "panes",
      orientation: "horizontal" as const,
      // Their sizes were shares of splits that are gone.
      children: kept.map(({ size: _size, ...pane }) => pane),
    },
  };
};

/** The saved layout, without the tabs of chats that are gone. An unsent new chat stays. */
const readLayout = (listed: ReadonlySet<string>) => {
  try {
    const saved: unknown = JSON.parse(
      sessionStorage.getItem(storageKey) ??
        localStorage.getItem(storageKey) ??
        "null"
    );

    const model = normalizeWorkspaceModel<ChatTabData>(saved, {
      mapTab: (tab) =>
        listed.has(tab.id) || isNextDraft(tab, listed) ? tab : null,
    });

    return model && withinPaneLimit(model);
  } catch {
    return null;
  }
};

const emptyLayout = (): WorkspaceModel<ChatTabData> => ({
  version: 1,
  root: { type: "tabset", id: "main", tabs: [] },
});

/**
 * The layout a page load starts with: the saved one, already showing what the URL names, so no
 * other tab is ever selected on the way there.
 */
export const openingLayout = (
  listed: ReadonlySet<string>,
  chatId: string | undefined
) => {
  // A copy of its own, so it is changed in place.
  const model = readLayout(listed) ?? emptyLayout();
  const panes = panesOf(model);

  // "/" names a new chat, and a chat's URL names that chat.
  const isNamed = (tab: ChatTab | undefined) =>
    tab !== undefined &&
    (chatId === undefined ? isNextDraft(tab, listed) : tab.id === chatId);

  if (chatId === undefined && panes.some((p) => isNamed(selectedTabOf(p)))) {
    return model;
  }

  const pane = panes.find((p) => p.tabs.some(isNamed)) ?? panes[0];

  if (pane === undefined) {
    return model;
  }

  let tab = pane.tabs.find(isNamed);

  if (tab === undefined) {
    tab = chatId === undefined ? draftTab() : { id: chatId, data: {} };
    pane.tabs.push(tab);
  }

  pane.selectedId = tab.id;

  return model;
};
