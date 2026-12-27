// @vitest-environment jsdom
import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerSessionOptions,
} from "@erbium-ui/react/composer";
import { initialView } from "@erbium/showcase/scripted-session";
import { Composer as SharedComposer } from "@erbium/ui/blocks/composer";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useMemo } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { capabilities } from "@/chat/tools";

import { Composer, ComposerPanel } from "./composer";

type ChatProps = Partial<ComposerSessionOptions<ComposerMessage<unknown>>> &
  Pick<React.ComponentProps<typeof Composer>, "entrance">;

/** The composer as a chat renders it: its state around the box. */
const PromptBox = ({ entrance, ...options }: ChatProps) => {
  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const session = useComposerSession({
    queue,
    chat: { state: "finished" },
    send: () => {},
    ...options,
  });

  return (
    <Composer entrance={entrance} session={session}>
      <ComposerPanel
        view={initialView}
        capabilities={capabilities}
        onAction={() => {}}
        onError={(error) => {
          throw error;
        }}
      />
    </Composer>
  );
};

const paste = (surface: HTMLElement, markdown: string) => {
  fireEvent.paste(surface, {
    clipboardData: {
      files: [],
      getData: (type: string) => (type === "text/plain" ? markdown : ""),
      types: ["text/plain"],
    },
  });
};

const findBeam = () =>
  document.querySelector<HTMLElement>('[data-slot="border-beam"]');

/** One composer whose frame renders in one place, then another. */
const movingBox = (place: "dock" | "lightbox") => (
  <SharedComposer.Root scopeKey="moves" label="Draft" onSubmit={() => {}}>
    <div data-place={place} key={place}>
      <SharedComposer.Frame>
        <SharedComposer.Beam />
        <SharedComposer.Input />
      </SharedComposer.Frame>
    </div>
  </SharedComposer.Root>
);

describe(Composer, () => {
  beforeEach(() => {
    // jsdom has no layout for ProseMirror to measure when focus moves between editors.
    // The attachment strip measures active animations, which jsdom does not implement.
    Object.defineProperty(Element.prototype, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    Object.defineProperties(Range.prototype, {
      getClientRects: { configurable: true, value: () => [] },
      getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn<() => void>();
        unobserve = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
      }
    );
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(Element.prototype, "getAnimations");
    Reflect.deleteProperty(Range.prototype, "getClientRects");
    Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
    vi.unstubAllGlobals();
  });

  it("plays one sweep on mount and keeps it through edits", async () => {
    const { container } = render(
      <SharedComposer.Root scopeKey="beam" label="Draft" onSubmit={() => {}}>
        <SharedComposer.Frame>
          <SharedComposer.Beam />
          <SharedComposer.Input />
        </SharedComposer.Frame>
      </SharedComposer.Root>
    );

    const surface = await screen.findByRole("textbox");

    const beam = container.querySelector<HTMLElement>(
      '[data-slot="border-beam"]'
    );

    expect(beam?.dataset.effect).toBe("sweep");
    expect(beam?.dataset.playback).toBe("once");

    paste(surface, "Hello");

    expect(container.querySelector('[data-slot="border-beam"]')).toBe(beam);
  });

  it("inserts a slash command without sending", async () => {
    const onSubmit = vi.fn<() => void>();
    render(<PromptBox send={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    surface.focus();
    paste(surface, "/");
    await screen.findByRole("option", { name: /List files/u });
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(surface.textContent).toContain("List the workspace files");
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps a draft editable but unsent while the chat loads", async () => {
    const onSubmit = vi.fn<() => void>();
    render(
      <PromptBox
        chat={{ isHydrating: true, state: "finished" }}
        send={onSubmit}
      />
    );
    const surface = await screen.findByRole("textbox");
    paste(surface, "Early");
    fireEvent.keyDown(surface, { key: "Enter" });

    expect(surface.getAttribute("contenteditable")).toBe("true");
    expect(screen.getByRole("button", { name: "Send" }).ariaDisabled).toBe(
      "true"
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("plays the intro beam once per composer, wherever its frame moves", async () => {
    const { rerender } = render(movingBox("dock"));
    await screen.findByRole("textbox");

    expect(findBeam()).not.toBeNull();

    rerender(movingBox("lightbox"));

    expect(findBeam()).toBeNull();
  });

  it("stays quiet while a reply streams", async () => {
    render(<PromptBox chat={{ state: "working" }} entrance={false} />);
    await screen.findByRole("textbox");

    expect(findBeam()).toBeNull();
  });

  it("plays its intro beam once and stays quiet when it sends", async () => {
    let settle!: () => void;

    const send = vi.fn<() => Promise<void>>(async () => {
      // oxlint-disable-next-line promise/avoid-new -- hold the send open to inspect its submitting frame.
      await new Promise<void>((resolve) => {
        settle = resolve;
      });
    });

    render(<PromptBox send={send} />);
    const surface = await screen.findByRole("textbox");

    expect(findBeam()?.dataset.playback).toBe("once");

    paste(surface, "Sent once");
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(send).toHaveBeenCalledOnce();
    });

    // Submitting gives the intro beam no second run.
    expect(findBeam()).toBeNull();

    settle();
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).not.toContain("Sent");
    });

    expect(findBeam()).toBeNull();
  });

  it("keeps a rejected draft and prevents duplicate sends until retry", async () => {
    let fail!: (reason: Error) => void;

    // oxlint-disable-next-line promise/avoid-new -- bridge the run-start callback on ES2023, which lacks Promise.withResolvers.
    const receipt = new Promise<void>((_resolve, reject) => {
      fail = reject;
    });

    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockReturnValueOnce(receipt)
      .mockResolvedValue(undefined);

    render(<PromptBox send={onSubmit} />);
    const surface = await screen.findByRole("textbox");
    paste(surface, "Keep this");
    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce();
    });
    fireEvent.keyDown(surface, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    fail(new Error("Disconnected"));
    await screen.findByText("Disconnected");

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(surface.textContent).toBe("Keep this");

    fireEvent.keyDown(surface, { key: "Enter" });
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).not.toContain(
        "Keep this"
      );
    });

    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("queues a follow-up during a reply, and keeps Stop within reach", async () => {
    const stop = vi.fn<() => void>();
    const send = vi.fn<() => void>();
    render(<PromptBox chat={{ state: "working", stop }} send={send} />);
    const surface = await screen.findByRole("textbox");

    expect(screen.queryByRole("button", { name: "Queue" })).toBeNull();

    paste(surface, "Then this");
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));

    expect(stop).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Queue" }));
    const list = await screen.findByRole("region", { name: "Queued prompts" });

    expect(list.textContent).toContain("Then this");
    expect(send).not.toHaveBeenCalled();
  });

  it("stops a reply with Escape once the menu is closed", async () => {
    const onStop = vi.fn<() => void>();
    render(<PromptBox chat={{ state: "working", stop: onStop }} />);
    const surface = await screen.findByRole("textbox");
    surface.focus();
    paste(surface, "/");
    await screen.findByRole("option", { name: /List files/u });
    fireEvent.keyDown(surface, { key: "Escape" });

    expect(onStop).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.queryByRole("option")).toBeNull();
    });
    fireEvent.keyDown(surface, { key: "Escape" });

    expect(onStop).toHaveBeenCalledOnce();
  });
});
