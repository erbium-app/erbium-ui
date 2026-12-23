// @vitest-environment jsdom
import { LightboxProvider } from "@erbium/ui/blocks/lightbox";
import { SidebarRoot } from "@erbium/ui/components/sidebar";
import { useWorkspaceRef } from "@erbium/ui/components/workspace";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import type { ChatTabData } from "./chat-layout";
import type { ListedChat } from "./chat-list";
import { ChatWorkspace } from "./chat-workspace";

const chats: ListedChat[] = [
  { id: "one", title: "First chat", updatedAt: 2 },
  { id: "two", title: "Second chat", updatedAt: 1 },
];

const Page = () => {
  const workspaceRef = useWorkspaceRef<ChatTabData>();

  return <ChatWorkspace chats={chats} workspaceRef={workspaceRef} />;
};

const delay = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a timer as a promise.
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const savedPane = (id: string, chat: string) => ({
  id,
  type: "tabset",
  selectedId: chat,
  tabs: [{ id: chat, data: chat === "new" ? { draft: true } : {} }],
});

const renderAt = (path: string) => {
  const rootRoute = createRootRoute({
    component: () => (
      <LightboxProvider>
        <SidebarRoot>
          <Page />
        </SidebarRoot>
      </LightboxProvider>
    ),
  });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [path] }),
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: "/" }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/chats/$chatId",
        // As the app's does: the address changes before the chat is known.
        loader: async () => {
          await delay(20);
        },
      }),
    ]),
  });

  // SAFETY: the test's routes stand in for the app's registered ones.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- not the app's registered type.
  render(<RouterProvider router={router as never} />);

  return router;
};

// oxlint-disable-next-line typescript/promise-function-async -- already a promise.
const tab = (name: RegExp) => screen.findByRole("tab", { name });

describe(ChatWorkspace, () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    // jsdom lays nothing out.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn<() => void>();
        unobserve = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
      }
    );
    // Saved transcripts are empty, and no run is going.
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(
        async () =>
          await Promise.resolve(
            Response.json({ messages: [], activeRun: null, interrupts: null })
          )
      )
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("opens the URL's chat in a tab, and a new tab for the next one", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);

    router.history.push("/chats/two");

    const second = await tab(/Second chat/u);
    await waitFor(() => {
      expect(second.getAttribute("aria-selected")).toBe("true");
    });

    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });

  it("takes the URL to the tab that is chosen or left after a close", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/chats/two");
    await tab(/Second chat/u);

    fireEvent.click(await tab(/First chat/u));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/chats/one");
    });

    fireEvent.click(screen.getByRole("button", { name: "Close First chat" }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/chats/two");
    });
  });

  it("leaves a new chat when the last tab closes", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);

    fireEvent.click(screen.getByRole("button", { name: "Close First chat" }));

    await tab(/New chat/u);

    expect(router.state.location.pathname).toBe("/");
  });

  it("does not bring a closed new chat back while the next one loads", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/");
    await tab(/New chat/u);

    fireEvent.click(screen.getByRole("button", { name: "Close New chat" }));
    await waitFor(() => {
      expect(router.state.resolvedLocation?.pathname).toBe("/chats/one");
    });

    expect(screen.queryByRole("tab", { name: /New chat/u })).toBeNull();
  });

  it("has one sidebar button, in the first pane's strip", async () => {
    renderAt("/chats/one");
    await tab(/First chat/u);

    expect(screen.getAllByRole("button", { name: /sidebar/iu })).toHaveLength(
      1
    );
  });

  it("restores the saved tabs", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/chats/two");
    await tab(/Second chat/u);
    cleanup();

    renderAt("/chats/two");

    await tab(/First chat/u);
    const second = await tab(/Second chat/u);

    expect(second.getAttribute("aria-selected")).toBe("true");
  });

  it("brings an unsent new chat back after a reload", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/");
    await tab(/New chat/u);
    cleanup();

    renderAt("/chats/one");

    await tab(/First chat/u);

    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });

  it("never shows another tab as selected while it reloads", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/chats/two");
    await tab(/Second chat/u);
    cleanup();

    // The saved layout has the second chat selected, and the URL names the first.
    const changes: string[] = [];

    const observer = new MutationObserver((records) => {
      for (const { target } of records) {
        changes.push(target.textContent ?? "");
      }
    });

    observer.observe(document.body, {
      attributeFilter: ["aria-selected"],
      subtree: true,
    });
    renderAt("/chats/one");
    const first = await tab(/First chat/u);
    await delay(60);
    observer.disconnect();

    expect(first.getAttribute("aria-selected")).toBe("true");
    expect(changes).toStrictEqual([]);
  });

  it("stays on the URL's chat when a new chat is open in another pane", async () => {
    localStorage.setItem(
      "erbium-chat-layout",
      JSON.stringify({
        version: 1,
        root: {
          type: "split",
          id: "split",
          orientation: "horizontal",
          children: [
            {
              type: "tabset",
              id: "start",
              selectedId: "one",
              tabs: [{ id: "one", data: {} }],
            },
            {
              type: "tabset",
              id: "end",
              selectedId: "new",
              tabs: [{ id: "new", data: { draft: true } }],
            },
          ],
        },
      })
    );

    const router = renderAt("/chats/one");
    await tab(/New chat/u);
    await delay(100);

    expect(router.state.location.pathname).toBe("/chats/one");
  });

  it("keeps its own layout when another browser tab saves over the shared one", async () => {
    const router = renderAt("/chats/one");
    await tab(/First chat/u);
    router.history.push("/chats/two");
    await tab(/Second chat/u);
    cleanup();
    localStorage.setItem(
      "erbium-chat-layout",
      JSON.stringify({ version: 1, root: { type: "tabset", tabs: [] } })
    );

    renderAt("/chats/two");

    await tab(/Second chat/u);

    expect(screen.getAllByRole("tab")).toHaveLength(2);
  });

  it("takes the URL to the pane whose chat is clicked into", async () => {
    localStorage.setItem(
      "erbium-chat-layout",
      JSON.stringify({
        version: 1,
        root: {
          type: "split",
          id: "split",
          orientation: "horizontal",
          children: [
            {
              type: "tabset",
              id: "start",
              selectedId: "one",
              tabs: [{ id: "one", data: {} }],
            },
            {
              type: "tabset",
              id: "end",
              selectedId: "two",
              tabs: [{ id: "two", data: {} }],
            },
          ],
        },
      })
    );
    const router = renderAt("/chats/one");
    await tab(/Second chat/u);

    const [, other] = await screen.findAllByRole("textbox", { name: "Prompt" });
    fireEvent.click(other);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/chats/two");
    });
  });

  it("folds a layout saved with three panes into two", async () => {
    localStorage.setItem(
      "erbium-chat-layout",
      JSON.stringify({
        version: 1,
        root: {
          type: "split",
          id: "split",
          orientation: "horizontal",
          children: [
            savedPane("a", "one"),
            savedPane("b", "two"),
            savedPane("c", "new"),
          ],
        },
      })
    );

    renderAt("/chats/one");
    await tab(/New chat/u);

    expect(screen.getAllByRole("tablist")).toHaveLength(2);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });
});
