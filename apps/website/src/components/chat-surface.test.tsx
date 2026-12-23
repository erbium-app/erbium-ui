import { LightboxProvider } from "@erbium/ui/blocks/lightbox";
import { createChat } from "@shadcn/helpers/tanstack-ai";
// @vitest-environment jsdom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Schema } from "effect";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { scriptedAgent } from "@/chat/testing";

import { ChatLayout } from "./chat-surface";

interface Run {
  threadId: string;
  /** The prompt it answers. */
  text: string;
  messageCount: number;
  /** Starts the run and leaves it going. */
  begin: () => void;
  start: () => void;
  fail: () => void;
}

let runs: Run[] = [];

/** Prompts given to a running reply, which each test takes in or gives back by hand. */
let steered: { text: string; settle: (taken: boolean) => void }[] = [];

const decodeSteer = Schema.decodeUnknownSync(
  Schema.Struct({ text: Schema.String })
);

const decodeRun = Schema.decodeUnknownSync(
  Schema.Struct({
    messages: Schema.Array(Schema.Unknown),
    runId: Schema.String,
    threadId: Schema.String,
  })
);

// A server with empty transcripts whose runs each test starts or fails by hand.
const server = async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(
    new URL(input instanceof Request ? input.url : input, "http://site.test"),
    init
  );

  if (request.method === "GET") {
    return Response.json({ messages: [], activeRun: null, interrupts: null });
  }

  if (request.url.endsWith("/cancel")) {
    return Response.json({});
  }

  if (request.url.endsWith("/steer")) {
    const { text } = decodeSteer(await request.json());

    // oxlint-disable-next-line promise/avoid-new -- the test settles it.
    return await new Promise<Response>((resolve) => {
      steered.push({
        text,
        settle: (taken) => {
          resolve(Response.json(taken));
        },
      });
    });
  }

  const { messages, runId, threadId } = decodeRun(await request.json());
  const prompt = JSON.stringify(messages.at(-1));

  const stream = new ReadableStream<Uint8Array>({
    start: (controller) => {
      // As `fetch` does, the body fails once the request is aborted.
      request.signal.addEventListener("abort", () => {
        controller.error(request.signal.reason);
      });
      runs.push({
        threadId,
        messageCount: messages.length,
        text:
          ["First", "Second", "Third"].find((text) => prompt.includes(text)) ??
          prompt,
        begin: () => {
          controller.enqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify({ type: "RUN_STARTED", threadId, runId })}\n\n`
            )
          );
        },
        start: () => {
          // Nobody reads it any more.
          if (request.signal.aborted) {
            return;
          }

          const events = [
            { type: "RUN_STARTED", threadId, runId },
            { type: "RUN_FINISHED", threadId, runId },
          ];

          controller.enqueue(
            new TextEncoder().encode(
              events
                .map((event) => `data: ${JSON.stringify(event)}\n\n`)
                .join("")
            )
          );
          controller.close();
        },
        fail: () => {
          controller.error(new Error("offline"));
        },
      });
    },
  });

  return new Response(stream, {
    headers: { "content-type": "text/event-stream" },
  });
};

const open = (path = "/w/atlas") => {
  const root = createRootRoute();

  const workspace = createRoute({
    getParentRoute: () => root,
    path: "/w/$workspaceSlug",
    component: Outlet,
  });

  const layout = createRoute({
    getParentRoute: () => workspace,
    id: "_chat",
    component: ChatLayout,
  });

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [path] }),
    routeTree: root.addChildren([
      workspace.addChildren([
        layout.addChildren([
          createRoute({ getParentRoute: () => layout, path: "/" }),
          createRoute({
            getParentRoute: () => layout,
            path: "/chats/$chatId",
          }),
        ]),
      ]),
    ]),
  });

  // SAFETY: this stand-in tree has the paths the surface uses, not the app's registered type.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the same stand-in.
  const app = <RouterProvider router={router as never} />;

  render(<LightboxProvider>{app}</LightboxProvider>);

  return router;
};

const type = async (text: string) => {
  const surface = await screen.findByRole("textbox", { name: "Prompt" });
  fireEvent.paste(surface, {
    clipboardData: {
      files: [],
      getData: (format: string) => (format === "text/plain" ? text : ""),
      types: ["text/plain"],
    },
  });

  return surface;
};

const submit = async (text: string) => {
  const surface = await type(text);
  fireEvent.keyDown(surface, { key: "Enter" });

  return surface;
};

const send = async (text: string) => {
  const surface = await submit(text);
  await waitFor(() => {
    expect(runs).toHaveLength(1);
  });

  return surface;
};

const prompt = () => screen.getByRole("textbox", { name: "Prompt" });

const stashKey = () => {
  fireEvent.keyDown(prompt(), { altKey: true, code: "KeyS", key: "s" });
};

/** What the reader wrote, without the suggestion shown after the caret. */
const written = () => {
  const text = prompt().cloneNode(true);

  if (text instanceof Element) {
    text.querySelector("[data-editor-completion]")?.remove();
  }

  return text.textContent;
};

/** The follow-ups in line, in order. */
const queued = () => {
  const list = screen.queryByRole("region", { name: "Queued prompts" });

  return [...(list?.querySelectorAll('[data-slot="item-title"]') ?? [])].map(
    ({ textContent }) => textContent
  );
};

/** Submits, and waits for the box to be ready for the next prompt. */
const submitted = async (text: string) => {
  await submit(text);
  await waitFor(() => {
    expect(written()).toBe("");
  });
};

/** A chat with its first reply under way and two follow-ups in line. */
const openBusy = async (path: string) => {
  const router = open(path);
  await send("First");
  runs[0]?.begin();
  await waitFor(() => {
    expect(written()).toBe("");
  });
  await submitted("Second");
  await submitted("Third");

  expect(queued()).toStrictEqual(["Second", "Third"]);

  return router;
};

const click = (name: string, index = 0) => {
  const button = screen.getAllByRole("button", { name }).at(index);

  fireEvent.click(button ?? document.body);
};

const goTo = async (router: ReturnType<typeof open>, chatId: string) => {
  // SAFETY: the stand-in tree has this path.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- not the app's registered type.
  await router.navigate({
    params: { chatId, workspaceSlug: "atlas" },
    to: "/w/$workspaceSlug/chats/$chatId",
  } as never);
};

const beam = () => document.querySelector('[data-slot="border-beam"]');

const frame = () => document.querySelector('[data-slot="composer-frame"]');

const heading = () =>
  screen.queryByRole("heading", { name: "What should the agent do?" });

// A chat whose agent draws one lighthouse.
const drawLighthouse = () =>
  scriptedAgent(
    createChat()
      .user("Draw a lighthouse")
      .assistant(({ writer }) => {
        writer
          .tool("generate_image", { input: { prompt: "a lighthouse" } })
          .output({
            images: [
              {
                alt: "A lighthouse",
                height: 768,
                id: "lighthouse",
                src: "data:image/svg+xml,%3Csvg%2F%3E",
                width: 1024,
              },
            ],
          });
      })
  );

describe(ChatLayout, () => {
  beforeEach(() => {
    steered = [];
    runs = [];
    localStorage.clear();
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    Object.defineProperties(Range.prototype, {
      getClientRects: { configurable: true, value: () => [] },
      getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
    });

    class Observer {
      observe = vi.fn<() => void>();
      unobserve = vi.fn<() => void>();
      disconnect = vi.fn<() => void>();
    }

    vi.stubGlobal("ResizeObserver", Observer);
    vi.stubGlobal("IntersectionObserver", Observer);
    vi.stubGlobal("fetch", server);
    vi.stubGlobal("scrollTo", () => {});
    // The lightbox keeps the image it shows in view behind it.
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: () => {},
    });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(Element.prototype, "getAnimations");
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    vi.unstubAllGlobals();
  });

  it("keeps one composer while the first send gives the chat its URL", async () => {
    const router = open();
    await screen.findByRole("textbox", { name: "Prompt" });
    const composer = frame();
    await send("Hello");

    // Docked at once, before the URL changes.
    expect(heading()).toBeNull();
    expect(router.state.location.pathname).toBe("/w/atlas");

    runs[0]?.start();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/w/atlas/chats/${runs[0]?.threadId ?? ""}`
      );
    });

    expect(frame()).toBe(composer);

    // The accepted send gives the composer a fresh editor, which takes focus back.
    await waitFor(() => {
      const editor = screen.getByRole("textbox", { name: "Prompt" });

      expect(editor.textContent).not.toContain("Hello");
      expect(document.activeElement).toBe(editor);
    });

    // The same composer: its intro beam has given way to the send and does not play again.
    expect(beam()).toBeNull();
    expect(screen.getByText("Hello")).toBeDefined();
  });

  it("does not sweep a saved chat's composer as it opens", async () => {
    open("/w/atlas/chats/saved");
    await screen.findByRole("textbox", { name: "Prompt" });

    expect(beam()).toBeNull();
  });

  it("starts another chat afresh, with a new id and sweep", async () => {
    const router = open();
    await screen.findByRole("textbox", { name: "Prompt" });
    const swept = beam();
    await send("First");
    const first = runs[0]?.threadId;
    runs[0]?.start();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/w/atlas/chats/${first ?? ""}`
      );
    });
    await router.navigate({
      params: { workspaceSlug: "atlas" },
      to: "/w/$workspaceSlug",
    });
    await waitFor(() => {
      expect(heading()).not.toBeNull();
    });

    expect(beam()).not.toBe(swept);

    runs = [];
    await send("Second");

    expect(runs[0]?.threadId).not.toBe(first);
  });

  it("starts from a prompt that fills the draft and never sends", async () => {
    open("/w/atlas");
    await type("list");
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /^Explain/u })).toBeNull();
    });
    click("List the workspace files");

    expect(written()).toBe("List the workspace files");
    expect(runs).toHaveLength(0);

    await submit("");
    await waitFor(() => {
      expect(runs[0]?.text).toContain('"content":"List the workspace files"');
    });

    expect(screen.queryByRole("button", { name: /^Generate/u })).toBeNull();
  });

  it("returns to the middle with the draft when nothing starts", async () => {
    const router = open();
    const surface = await send("Keep this");
    runs[0]?.fail();
    await screen.findByText(/Send unconfirmed/u);

    expect(heading()).not.toBeNull();
    expect(router.state.location.pathname).toBe("/w/atlas");
    expect(surface.textContent).toBe("Keep this");
  });

  it("leaves a reader who opens another chat before the run starts", async () => {
    const router = open();
    await send("Hello");
    await goTo(router, "other");
    runs[0]?.start();
    await waitFor(() => {
      expect(heading()).toBeNull();
    });

    expect(router.state.location.pathname).toBe("/w/atlas/chats/other");
  });

  it("keeps each chat's unsent prompt across chats and a reload", async () => {
    const router = open();
    await type("New idea");
    await goTo(router, "other");
    await waitFor(() => {
      expect(written()).toBe("");
    });
    await type("Reply");
    await router.navigate({
      params: { workspaceSlug: "atlas" },
      to: "/w/$workspaceSlug",
    });
    await waitFor(() => {
      expect(written()).toBe("New idea");
    });

    // A reload mounts everything again from storage.
    cleanup();
    open("/w/atlas/chats/other");
    await waitFor(() => {
      expect(written()).toBe("Reply");
    });
  });

  it("forgets a prompt once it is accepted, and keeps one that never started", async () => {
    const router = open();
    await send("Hello");
    runs[0]?.start();
    await waitFor(() => {
      expect(written()).toBe("");
      expect(router.state.location.pathname).toMatch(/^\/w\/atlas\/chats\//u);
    });
    cleanup();
    open();
    await screen.findByRole("textbox", { name: "Prompt" });

    expect(written()).toBe("");

    runs = [];
    await send("Keep this");
    runs[0]?.fail();
    await screen.findByText(/Send unconfirmed/u);
    cleanup();
    open();
    await waitFor(() => {
      expect(written()).toBe("Keep this");
    });
  });

  it("sends each follow-up once, in order and to its own chat", async () => {
    const router = await openBusy("/w/atlas/chats/one");
    await goTo(router, "two");
    await waitFor(() => {
      expect(queued()).toStrictEqual([]);
    });

    expect(runs).toHaveLength(1);

    await goTo(router, "one");
    await waitFor(() => {
      expect(runs).toHaveLength(2);
    });
    runs[1]?.start();
    await waitFor(() => {
      expect(runs).toHaveLength(3);
    });
    runs[2]?.start();
    await waitFor(() => {
      expect(queued()).toStrictEqual([]);
    });

    expect(runs.map(({ threadId, text }) => [threadId, text])).toStrictEqual([
      ["one", "First"],
      ["one", "Second"],
      ["one", "Third"],
    ]);
  });

  it("holds the follow-ups after Stop until they are resumed", async () => {
    await openBusy("/w/atlas/chats/stopped");
    click("Stop");
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    });

    expect(runs).toHaveLength(1);

    click("Resume");
    await waitFor(() => {
      expect(runs[1]?.text).toBe("Second");
    });
  });

  it("gives a prompt back without an error when it is stopped before its run starts", async () => {
    open("/w/atlas/chats/early");
    await send("First");
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Stop" })).toBeDefined();
    });
    click("Stop");
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Send" }).ariaDisabled
      ).not.toBe("true");
    });

    expect(written()).toBe("First");
    expect(screen.queryByRole("alert")).toBeNull();

    // Nor does it stay behind in the transcript.
    await waitFor(() => {
      expect(screen.queryAllByText("First")).toHaveLength(1);
    });
  });

  it("gives a follow-up back to edit", async () => {
    await openBusy("/w/atlas/chats/edited");
    click("Edit");

    expect(written()).toBe("Second");
    expect(queued()).toStrictEqual(["Third"]);

    await submitted("");

    expect(queued()).toStrictEqual(["Third", "Second"]);
  });

  it("steers the running reply, or waits for a turn when it ends first", async () => {
    await openBusy("/w/atlas/chats/steered");
    await type("Look at the tests");
    fireEvent.keyDown(prompt(), { ctrlKey: true, key: "Enter" });
    await waitFor(() => {
      expect(steered.map(({ text }) => text)).toStrictEqual([
        "Look at the tests",
      ]);
    });

    expect(queued()).toStrictEqual(["Look at the tests", "Second", "Third"]);

    steered[0]?.settle(true);
    await waitFor(() => {
      expect(queued()).toStrictEqual(["Second", "Third"]);
    });

    click("Steer", 1);
    await waitFor(() => {
      expect(steered[1]?.text).toBe("Third");
    });
    steered[1]?.settle(false);
    await waitFor(() => {
      expect(screen.queryByText("Steering")).toBeNull();
    });

    expect(queued()).toStrictEqual(["Third", "Second"]);
  });

  it("keeps a failed follow-up for Retry", async () => {
    await openBusy("/w/atlas/chats/failed");
    runs[0]?.start();
    await waitFor(() => {
      expect(runs[1]?.text).toBe("Second");
    });
    runs[1]?.fail();
    await screen.findByRole("button", { name: "Retry" });

    expect(runs).toHaveLength(2);

    click("Retry");
    await waitFor(() => {
      expect(runs[2]?.text).toBe("Second");
    });

    // The failed attempt left nothing behind in the transcript.
    expect(runs[2]?.messageCount).toBe(2);
  });

  it("brings a new chat's stash back in the chat it became", async () => {
    const router = open();
    await type("A long thought");
    stashKey();

    expect(localStorage.getItem("erbium-chat-stash:new")).not.toBeNull();

    await send("First");
    runs[0]?.start();
    await waitFor(() => {
      expect(router.state.location.pathname).toContain("/w/atlas/chats/");
    });
    await waitFor(() => {
      expect(localStorage.getItem("erbium-chat-stash:new")).toBeNull();
    });

    expect(written()).toBe("A long thought");
  });

  it("stashes a prompt for its chat, and brings it back after the next send", async () => {
    const router = open("/w/atlas/chats/stash");
    await type("A long thought");
    stashKey();

    expect(written()).toBe("");
    expect(localStorage.getItem("erbium-chat-stash:stash")).toContain(
      "A long thought"
    );

    await goTo(router, "other");
    stashKey();

    expect(written()).toBe("");

    await goTo(router, "stash");
    await send("First");
    runs[0]?.start();
    await waitFor(() => {
      expect(written()).toBe("A long thought");
    });
  });

  it("works without storage", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("full");
      },
    });
    open();
    await send("Hello");
    runs[0]?.start();
    await waitFor(() => {
      expect(written()).toBe("");
    });
  });

  it("recalls the chat's prompts in an empty box", async () => {
    vi.stubGlobal(
      "fetch",
      scriptedAgent(createChat().user("Hello").assistant("Hi."))
    );
    open();
    await submit("Hello");
    await screen.findByText("Hi.");
    await waitFor(() => {
      expect(written()).not.toContain("Hello");
    });
    fireEvent.keyDown(prompt(), { key: "ArrowUp" });

    expect(written()).toBe("Hello");
  });

  it("streams a scripted reply into the chat", async () => {
    vi.stubGlobal(
      "fetch",
      scriptedAgent(
        createChat().user("Hello").assistant("A scripted reply, word by word.")
      )
    );
    const router = open();
    await submit("Hello");

    await expect(
      screen.findByText("A scripted reply, word by word.")
    ).resolves.toBeDefined();
    expect(router.state.location.pathname).toMatch(/^\/w\/atlas\/chats\//u);
  });

  it("moves the composer, draft and all, under an opened image and back", async () => {
    vi.stubGlobal("fetch", drawLighthouse());
    open();
    await submit("Draw a lighthouse");

    const image = await screen.findByRole("button", {
      name: "Open A lighthouse",
    });

    await type("Brighter");
    fireEvent.click(image);

    const viewer = await screen.findByRole("dialog", {
      name: "Generated images",
    });

    // One box, now in the lightbox, with the unsent draft still in it.
    await waitFor(() => {
      expect(screen.getAllByRole("textbox", { name: "Prompt" })).toHaveLength(
        1
      );
    });

    expect(
      viewer.contains(screen.getByRole("textbox", { name: "Prompt" }))
    ).toBeTruthy();

    // Only the place holding the box morphs, and the moved box does not replay its intro beam.
    const morphing = document.querySelectorAll("[data-lightbox-companion]");

    expect(morphing).toHaveLength(1);
    expect(
      morphing[0]?.contains(screen.getByRole("textbox", { name: "Prompt" }))
    ).toBeTruthy();
    expect(viewer.querySelector('[data-slot="border-beam"]')).toBeNull();

    fireEvent.keyDown(viewer, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(screen.getByRole("textbox", { name: "Prompt" }).textContent).toBe(
      "Brighter"
    );
  });
});
