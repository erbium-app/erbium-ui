// @vitest-environment jsdom
/* oxlint-disable anti-slop/no-chained-type-assertions, anti-slop/require-safety-comment-for-type-assertion, anti-slop/no-unsafe-dictionary-type, sonarjs/shorthand-property-grouping, sonarjs/no-undefined-assignment, typescript/no-unsafe-type-assertion -- the test server sends scripted OpenCode events through the chat endpoints. */
import {
  initialSessionState,
  applySessionEvent,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeEvent,
  OpenCodeSessionState,
} from "@erbium-ui/react/streaming-response";
import { LightboxProvider } from "@erbium/ui/blocks/lightbox";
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

interface TestRun {
  reply: (text: string) => void;
  runId: string;
  text: string;
  threadId: string;
}

let runs: TestRun[] = [];
let steered: { settle: (taken: boolean) => void; text: string }[] = [];
let chats = new Map<string, OpenCodeSessionState>();
let failNextSend = false;

let runStreams = new Map<
  string,
  {
    emit: (event: OpenCodeEvent) => void;
    close: () => void;
  }
>();

const initialEvents = new Map<string, OpenCodeEvent[]>();

const encoder = new TextEncoder();
let created = 0;

const makeEvent = (
  type: string,
  data: Record<string, unknown>,
  _sessionID: string
): OpenCodeEvent => {
  created += 1;

  // SAFETY: a test event with the OpenCode envelope and the fields the reducer reads.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- scripted OpenCode event.
  return {
    created,
    data,
    id: `evt_${String(created)}`,
    type,
  } as unknown as OpenCodeEvent;
};

const update = (threadId: string, event: OpenCodeEvent) => {
  const current = chats.get(threadId) ?? initialSessionState;

  chats.set(threadId, applySessionEvent(current, event));
};

const replyText = (run: TestRun, text: string) => {
  const stream = runStreams.get(run.runId);

  if (!stream) {
    return;
  }

  const assistant = `msg_${run.runId}_reply`;

  const events = [
    makeEvent(
      "session.step.started",
      {
        agent: "workspace",
        assistantMessageID: assistant,
        credentialID: undefined,
        model: { id: "workspace", providerID: "erbium" },
        sessionID: run.threadId,
        started: Date.now(),
      },
      run.threadId
    ),
    makeEvent(
      "session.text.started",
      { assistantMessageID: assistant, ordinal: 0, sessionID: run.threadId },
      run.threadId
    ),
    makeEvent(
      "session.text.delta",
      {
        assistantMessageID: assistant,
        delta: text,
        ordinal: 0,
        sessionID: run.threadId,
      },
      run.threadId
    ),
    makeEvent(
      "session.text.ended",
      {
        assistantMessageID: assistant,
        ordinal: 0,
        sessionID: run.threadId,
        text,
      },
      run.threadId
    ),
    makeEvent(
      "session.step.ended",
      {
        assistantMessageID: assistant,
        cost: 0.001,
        finish: "stop",
        sessionID: run.threadId,
        tokens: {
          cache: { read: 0, write: 0 },
          input: 10,
          output: 5,
          reasoning: 0,
        },
      },
      run.threadId
    ),
    makeEvent(
      "session.execution.succeeded",
      { sessionID: run.threadId },
      run.threadId
    ),
    makeEvent(
      "session.status",
      { sessionID: run.threadId, status: { type: "idle" } },
      run.threadId
    ),
  ];

  for (const event of events) {
    update(run.threadId, event);
    stream.emit(event);
  }

  stream.close();
};

// A server speaking the website's OpenCode chat endpoints, with runs each test finishes by hand.
const server = async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(
    new URL(input instanceof Request ? input.url : input, "http://site.test"),
    init
  );

  const url = new URL(request.url);

  if (request.method === "GET") {
    const runId = url.searchParams.get("runId");
    const threadId = url.searchParams.get("threadId") ?? "";

    if (runId !== null) {
      let controller: ReadableStreamDefaultController<Uint8Array> | null = null;

      return new Response(
        new ReadableStream<Uint8Array>({
          start(streamController) {
            controller = streamController;

            const emit = (event: OpenCodeEvent) => {
              controller?.enqueue(
                encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
              );
            };

            const close = () => {
              controller?.close();
            };

            runStreams.set(runId, { close, emit });
            const pending = initialEvents.get(runId) ?? [];

            initialEvents.delete(runId);

            for (const event of pending) {
              update(threadId, event);
              emit(event);
            }
          },
        }),
        { headers: { "content-type": "text/event-stream" } }
      );
    }

    return Response.json({
      activeRun: null,
      state: chats.get(threadId) ?? initialSessionState,
    });
  }

  if (url.pathname.endsWith("/cancel")) {
    const { runId, threadId } = (await request.json()) as {
      runId: string;
      threadId: string;
    };

    const stream = runStreams.get(runId);

    if (stream) {
      const interrupted = makeEvent(
        "session.execution.interrupted",
        { reason: "user", sessionID: threadId },
        threadId
      );

      const idle = makeEvent(
        "session.status",
        { sessionID: threadId, status: { type: "idle" } },
        threadId
      );

      update(threadId, interrupted);
      update(threadId, idle);
      stream.emit(interrupted);
      stream.emit(idle);
      stream.close();
    }

    return Response.json({});
  }

  if (url.pathname.endsWith("/steer")) {
    const { text } = (await request.json()) as { text: string };

    // oxlint-disable-next-line promise/avoid-new -- the test settles it.
    return await new Promise<Response>((resolve) => {
      steered.push({
        settle: (taken) => {
          resolve(Response.json(taken));
        },
        text,
      });
    });
  }

  if (failNextSend) {
    failNextSend = false;

    return new Response(null, { status: 503 });
  }

  const body = (await request.json()) as {
    id?: string;
    prompt: { text: string };
    runId: string;
    threadId: string;
  };

  const base = chats.get(body.threadId) ?? initialSessionState;
  const promptID = body.id ?? `msg_${crypto.randomUUID()}`;

  const run: TestRun = {
    reply: (text) => {
      replyText(run, text);
    },
    runId: body.runId,
    text: body.prompt.text,
    threadId: body.threadId,
  };

  chats.set(body.threadId, base);
  runs.push(run);

  // The prompt and busy status arrive once the client follows the run.
  const events = [
    makeEvent(
      "session.inbox.enqueued",
      {
        inboxID: promptID,
        item: {
          delivery: "queue",
          payload: { text: body.prompt.text },
          type: "user",
        },
        sessionID: body.threadId,
      },
      body.threadId
    ),
    makeEvent(
      "session.status",
      { sessionID: body.threadId, status: { type: "busy" } },
      body.threadId
    ),
    makeEvent(
      "session.execution.started",
      { sessionID: body.threadId },
      body.threadId
    ),
    makeEvent(
      "session.inbox.delivered",
      { inboxID: promptID, sessionID: body.threadId },
      body.threadId
    ),
  ];

  initialEvents.set(body.runId, events);

  return Response.json({ runId: body.runId, state: base });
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
  surface.focus();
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
  const before = runs.length;
  const surface = await submit(text);
  await waitFor(() => {
    expect(runs).toHaveLength(before + 1);
  });

  return surface;
};

const prompt = () => screen.getByRole("textbox", { name: "Prompt" });

const stashKey = () => {
  fireEvent.keyDown(prompt(), { altKey: true, code: "KeyS", key: "s" });
};

const written = () => {
  const text = prompt().cloneNode(true);

  if (text instanceof Element) {
    text.querySelector("[data-editor-completion]")?.remove();
  }

  return text.textContent;
};

const queued = () => {
  const list = screen.queryByRole("region", { name: "Queued prompts" });

  return [...(list?.querySelectorAll('[data-slot="item-title"]') ?? [])].map(
    ({ textContent }) => textContent
  );
};

const submitted = async (text: string) => {
  await submit(text);
  await waitFor(() => {
    expect(written()).toBe("");
  });
};

const openBusy = async (path: string) => {
  const router = open(path);
  await send("First");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Stop" })).toBeDefined();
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

const drawLighthouse = () =>
  scriptedAgent("Here is your lighthouse.", {
    image: {
      alt: "A lighthouse",
      height: 768,
      id: "lighthouse",
      src: "data:image/svg+xml,%3Csvg%2F%3E",
      width: 1024,
    },
  });

describe(ChatLayout, () => {
  beforeEach(() => {
    steered = [];
    runs = [];
    chats = new Map();
    runStreams = new Map();
    failNextSend = false;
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

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/w/atlas/chats/${runs[0]?.runId === undefined ? "" : (runs[0]?.threadId ?? "")}`
      );
    });
    await waitFor(() => {
      expect(written()).toBe("");
    });

    expect(frame()).toBe(composer);
    expect(beam()).toBeNull();

    await waitFor(() => {
      const editor = screen.getByRole("textbox", { name: "Prompt" });

      expect(document.activeElement).toBe(editor);
    });

    runs[0]?.reply("Hi.");
    await screen.findByText("Hi.");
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
    runs[0]?.reply("First.");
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
      expect(runs).toHaveLength(1);
    });

    expect(runs[0]?.text).toBe("List the workspace files");
  });

  it("returns to the middle with the draft when nothing starts", async () => {
    const router = open();
    failNextSend = true;
    const surface = await submit("Keep this");
    await screen.findByText(/Send unconfirmed/u);

    expect(heading()).not.toBeNull();
    expect(router.state.location.pathname).toBe("/w/atlas");
    expect(surface.textContent).toBe("Keep this");
  });

  it("leaves a reader who opens another chat before the reply finishes", async () => {
    const router = open();
    await send("Hello");
    await goTo(router, "other");
    runs[0]?.reply("Done.");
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

    cleanup();
    open("/w/atlas/chats/other");
    await waitFor(() => {
      expect(written()).toBe("Reply");
    });
  });

  it("forgets a prompt once it is accepted, and keeps one that never started", async () => {
    const router = open();
    await send("Hello");
    runs[0]?.reply("Hi.");
    await waitFor(() => {
      expect(written()).toBe("");
      expect(router.state.location.pathname).toMatch(/^\/w\/atlas\/chats\//u);
    });
    cleanup();
    open();
    await screen.findByRole("textbox", { name: "Prompt" });

    expect(written()).toBe("");

    failNextSend = true;
    await submit("Keep this");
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
    runs[0]?.reply("First done.");
    await waitFor(() => {
      expect(runs).toHaveLength(2);
    });

    expect(runs[1]?.text).toBe("Second");

    runs[1]?.reply("Second done.");
    await waitFor(() => {
      expect(runs).toHaveLength(3);
    });

    expect(runs[2]?.text).toBe("Third");

    runs[2]?.reply("Third done.");
    await waitFor(() => {
      expect(queued()).toStrictEqual([]);
    });

    expect(runs.map(({ text, threadId }) => [threadId, text])).toStrictEqual([
      ["one", "First"],
      ["one", "Second"],
      ["one", "Third"],
    ]);
  });

  it("holds the follow-ups after Stop until they are resumed", async () => {
    await openBusy("/w/atlas/chats/stopped");
    click("Stop");
    await screen.findByRole("button", { name: "Resume" });

    expect(runs).toHaveLength(1);

    click("Resume");
    await waitFor(() => {
      expect(runs[1]?.text).toBe("Second");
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
    failNextSend = true;
    runs[0]?.reply("First done.");
    await screen.findByRole("button", { name: "Retry" });

    expect(runs).toHaveLength(1);

    click("Retry", screen.getAllByRole("button", { name: "Retry" }).length - 1);
    await waitFor(() => {
      expect(runs[1]?.text).toBe("Second");
    });
  });

  it("brings a new chat's stash back in the chat it became", async () => {
    const router = open();
    await type("A long thought");
    stashKey();

    expect(localStorage.getItem("erbium-chat-stash:new")).not.toBeNull();

    await send("First");
    runs[0]?.reply("Done.");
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
    runs[0]?.reply("Done.");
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
    runs[0]?.reply("Hi.");
    await waitFor(() => {
      expect(written()).toBe("");
    });
  });

  it("recalls the chat's prompts in an empty box", async () => {
    vi.stubGlobal("fetch", scriptedAgent("Hi."));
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
    vi.stubGlobal("fetch", scriptedAgent("A scripted reply, word by word."));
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

    await waitFor(() => {
      expect(screen.getAllByRole("textbox", { name: "Prompt" })).toHaveLength(
        1
      );
    });

    expect(
      viewer.contains(screen.getByRole("textbox", { name: "Prompt" }))
    ).toBeTruthy();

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
