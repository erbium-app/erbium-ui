// @vitest-environment jsdom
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

import type { TestRun, Steering } from "@/chat/testing";
import { scriptedAgent } from "@/chat/testing";

import { ChatLayout } from "./chat-surface";

const runs: TestRun[] = [];
let steered: Steering[] = [];
let failNextSend = false;

const open = (path = "/w/atlas", userId = "alice", workspaceId = "atlas") => {
  const root = createRootRoute();

  const workspace = createRoute({
    getParentRoute: () => root,
    path: "/w/$workspaceSlug",
    component: Outlet,
  });

  const layout = createRoute({
    getParentRoute: () => workspace,
    id: "_chat",
    component: () => <ChatLayout userId={userId} workspaceId={workspaceId} />,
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

  const app = <RouterProvider router={router} />;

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

const choose = async (label: string) => {
  const row = await screen.findByRole("option", { name: label });
  fireEvent.keyDown(row, { key: "Enter" });
  fireEvent.keyUp(row, { key: "Enter" });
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
  await router.navigate({
    params: { chatId, workspaceSlug: "atlas" },
    to: "/w/$workspaceSlug/chats/$chatId",
  });
};

const beam = () => document.querySelector('[data-slot="border-beam"]');
const frame = () => document.querySelector('[data-slot="composer-frame"]');

const followUp = () =>
  screen.queryByRole("button", { name: "Summarize the result" });

const heading = () =>
  screen.queryByRole("heading", { name: "What should the agent do?" });

const drawLighthouse = () => scriptedAgent("Here is your lighthouse.");

describe(ChatLayout, () => {
  beforeEach(() => {
    steered = [];
    runs.length = 0;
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
    vi.stubGlobal(
      "fetch",
      scriptedAgent(undefined, runs, steered, () => {
        const failed = failNextSend;
        failNextSend = false;

        return failed;
      })
    );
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

  it("binds a computer, model and compatible effort on the first prompt", async () => {
    open();
    fireEvent.click(await screen.findByRole("combobox", { name: "Computer" }));

    await choose("Sandbox demo");

    expect(
      screen.getByRole("combobox", { name: "Computer" }).textContent
    ).toContain("Sandbox demo");

    fireEvent.click(screen.getByRole("combobox", { name: "Reasoning effort" }));
    await choose("High");
    fireEvent.click(screen.getByRole("combobox", { name: "Model" }));
    fireEvent.click(await screen.findByRole("option", { name: /Quick/u }));

    expect(
      screen.queryByRole("combobox", { name: "Reasoning effort" })
    ).toBeNull();

    fireEvent.click(screen.getByRole("combobox", { name: "Model" }));
    fireEvent.click(await screen.findByRole("option", { name: /Workspace/u }));
    const effort = screen.getByRole("combobox", { name: "Reasoning effort" });

    expect(effort.textContent).toContain("Default");

    fireEvent.click(effort);
    await choose("Low");

    await submit("Start here");
    await waitFor(() => {
      expect(runs[0]?.target).toMatchObject({
        hostId: "sandbox",
        model: "workspace",
        effort: "low",
      });
    });

    expect(screen.queryByRole("combobox", { name: "Computer" })).toBeNull();

    runs[0]?.reply("Done.");
    await screen.findByText("Done.");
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

    runs.length = 0;
    await send("Second");

    expect(runs[0]?.threadId).not.toBe(first);
  });

  it("starts from a prompt that fills the draft and never sends", async () => {
    open("/w/atlas");
    await type("list");
    await screen.findByRole("button", { name: /^Explain/u });
    click("List the workspace files");
    await screen.findByRole("dialog");
    click("Replace");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    expect(written()).toBe("List the workspace files");
    expect(runs).toHaveLength(0);

    await submit("");
    await waitFor(() => {
      expect(runs).toHaveLength(1);
    });

    expect(runs[0]?.text).toBe("List the workspace files");
  });

  it("offers follow-ups for the latest completed turn and hides them while writing", async () => {
    open();
    await send("First");

    expect(followUp()).toBeNull();

    runs[0]?.reply("Reply one");
    await screen.findByRole("button", { name: "Summarize the result" });
    click("Summarize the result");

    expect(written()).toBe("Summarize the result");
    expect(runs).toHaveLength(1);
    expect(followUp()).toBeNull();

    await send("");

    expect(followUp()).toBeNull();

    runs[1]?.reply("Reply two");
    await screen.findByRole("button", { name: "Summarize the result" });
  });

  it("reports the most recent completed input and clears it during the next run", async () => {
    open();
    await send("First");
    runs[0]?.reply("Reply one");
    await screen.findByRole("button", { name: "Last input: 4.8K / 32K" });
    await send("Next");
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /^Last input/u })).toBeNull();
    });
    runs[1]?.reply("Reply two");
    await screen.findByRole("button", { name: "Last input: 4.8K / 32K" });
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

    expect(
      localStorage.getItem('erbium-chat-stash:["alice","atlas",null]')
    ).not.toBeNull();

    await send("First");
    runs[0]?.reply("Done.");
    await waitFor(() => {
      expect(router.state.location.pathname).toContain("/w/atlas/chats/");
    });
    await waitFor(() => {
      expect(
        localStorage.getItem('erbium-chat-stash:["alice","atlas",null]')
      ).toBeNull();
    });

    expect(written()).toBe("A long thought");
  });

  it("stashes a prompt for its chat, and brings it back after the next send", async () => {
    const router = open("/w/atlas/chats/stash");
    await type("A long thought");
    stashKey();

    expect(written()).toBe("");
    expect(
      localStorage.getItem('erbium-chat-stash:["alice","atlas","stash"]')
    ).toContain("A long thought");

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

  it("swaps saved pre-session settings with their prompt after reload", async () => {
    open();
    await type("Remote");
    fireEvent.click(screen.getByRole("combobox", { name: "Computer" }));
    await choose("Sandbox demo");
    stashKey();
    cleanup();
    open();
    await type("Cloud");
    stashKey();

    expect(written()).toBe("Remote");
    expect(
      screen.getByRole("combobox", { name: "Computer" }).textContent
    ).toContain("Sandbox demo");

    stashKey();

    expect(written()).toBe("Cloud");
    expect(
      screen.getByRole("combobox", { name: "Computer" }).textContent
    ).toContain("Cloud demo");
  });

  it("restores the latest choices alongside an unsent new prompt", async () => {
    open();
    await type("Keep my choices");
    fireEvent.click(screen.getByRole("combobox", { name: "Computer" }));
    await choose("Sandbox demo");
    fireEvent.click(screen.getByRole("combobox", { name: "Reasoning effort" }));
    await choose("High");
    cleanup();
    open();
    await waitFor(() => {
      expect(written()).toBe("Keep my choices");
    });

    expect(
      screen.getByRole("combobox", { name: "Computer" }).textContent
    ).toContain("Sandbox demo");
    expect(
      screen.getByRole("combobox", { name: "Reasoning effort" }).textContent
    ).toContain("High");

    fireEvent.keyDown(prompt(), { key: "Enter" });
    await waitFor(() => {
      expect(runs[0]?.target).toMatchObject({
        hostId: "sandbox",
        effort: "high",
      });
    });
    runs[0]?.reply("Accepted.");
    await screen.findByText("Accepted.");
    cleanup();
    open();

    const computer = await screen.findByRole("combobox", { name: "Computer" });

    expect(computer.textContent).toContain("Cloud demo");
  });

  it("keeps a restored prompt blocked when its computer is unavailable", async () => {
    open();
    await type("Do not redirect");
    cleanup();
    const key = 'erbium-chat-draft:["alice","atlas",null]';
    const record = localStorage.getItem(key) ?? "";

    localStorage.setItem(
      key,
      record.replace('"hostId":"demo"', '"hostId":"removed"')
    );
    open();

    const recover = await screen.findByRole("button", {
      name: "Use Cloud demo and Workspace",
    });

    fireEvent.keyDown(prompt(), { key: "Enter" });

    expect(runs).toHaveLength(0);
    expect(written()).toBe("Do not redirect");

    fireEvent.click(recover);
    fireEvent.keyDown(prompt(), { key: "Enter" });
    await waitFor(() => {
      expect(runs[0]?.text).toBe("Do not redirect");
    });
    runs[0]?.reply("Recovered.");
    await screen.findByText("Recovered.");
  });

  it("isolates new prompts by account and workspace and ignores legacy drafts", async () => {
    open();
    await type("Private draft");
    cleanup();

    const saved = localStorage.getItem(
      'erbium-chat-draft:["alice","atlas",null]'
    );

    expect(saved).toContain("Private draft");

    localStorage.setItem("erbium-chat-draft:new", saved ?? "");

    open("/w/atlas", "alice", "other");
    await screen.findByRole("textbox", { name: "Prompt" });

    expect(written()).toBe("");

    cleanup();
    open("/w/atlas", "bob", "atlas");
    await screen.findByRole("textbox", { name: "Prompt" });

    expect(written()).toBe("");

    cleanup();
    open();
    await waitFor(() => {
      expect(written()).toBe("Private draft");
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
      name: "Open Generated image 1",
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
    ).toBe(true);

    const morphing = document.querySelectorAll("[data-lightbox-companion]");

    expect(morphing).toHaveLength(1);
    expect(
      morphing[0]?.contains(screen.getByRole("textbox", { name: "Prompt" }))
    ).toBe(true);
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
