// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { settleChat, startChat, useTitle, useSidebarChats } from "./chat-list";
import type { ListedChat, SidebarChat } from "./chat-list";

const Row = ({ chat }: { chat: SidebarChat }) => (
  <li data-starting={chat.starting}>
    {chat.id}:{useTitle(chat)}
  </li>
);

const List = ({ listed }: { listed: ListedChat[] }) => (
  <ul>
    {useSidebarChats(listed, "atlas").map((chat) => (
      <Row key={chat.id} chat={chat} />
    ))}
  </ul>
);

const router = createRouter({
  history: createMemoryHistory(),
  routeTree: createRootRoute(),
});

const list = (listed: ListedChat[]) => (
  // SAFETY: the hooks only invalidate the router.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- not the app's registered type.
  <RouterContextProvider router={router as never}>
    <List listed={listed} />
  </RouterContextProvider>
);

const rows = () =>
  screen.queryAllByRole("listitem").map((row) => row.textContent);

describe(useSidebarChats, () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("holds an empty row from the send until the server lists the chat", () => {
    const view = render(list([]));
    act(() => {
      startChat("atlas", "new");
    });

    expect(rows()).toStrictEqual(["new:"]);

    view.rerender(list([{ id: "new", title: "Named", updatedAt: 1 }]));

    expect(rows()).toStrictEqual(["new:Named"]);

    act(() => {
      settleChat("new");
    });
    view.rerender(list([]));

    expect(rows()).toStrictEqual([]);
  });

  it("streams an untitled chat's title, reading its log once", async () => {
    let log!: ReadableStreamDefaultController<Uint8Array>;

    const fetch = vi.fn<(url: string) => Promise<Response>>(
      async () =>
        await Promise.resolve(
          new Response(
            new ReadableStream<Uint8Array>({
              start: (controller) => {
                log = controller;
              },
            }),
            { headers: { "content-type": "text/event-stream" } }
          )
        )
    );

    vi.stubGlobal("fetch", fetch);
    const invalidate = vi.spyOn(router, "invalidate").mockResolvedValue();

    const write = (
      offset: number,
      event: {
        type: "title.delta" | "title.completed";
        delta?: string;
        summary?: string;
      }
    ) => {
      log.enqueue(
        new TextEncoder().encode(
          `id: ${String(offset)}\ndata: ${JSON.stringify(event)}\n\n`
        )
      );
    };

    const listed = [{ id: "a", title: "", updatedAt: 1 }];
    render(
      <>
        {list(listed)}
        {list(listed)}
      </>
    );
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledOnce();
    });

    expect(fetch.mock.calls[0]?.[0]).toContain("runId=title-a");

    write(1, { type: "title.delta", delta: "Explain" });
    await waitFor(() => {
      expect(rows()).toStrictEqual(["a:Explain", "a:Explain"]);
    });
    write(2, { type: "title.delta", delta: " loaders" });
    write(3, { type: "title.completed", summary: "Explain loaders" });
    log.close();
    await waitFor(() => {
      expect(rows()).toStrictEqual(["a:Explain loaders", "a:Explain loaders"]);
      expect(invalidate).toHaveBeenCalledOnce();
    });
  });
});
