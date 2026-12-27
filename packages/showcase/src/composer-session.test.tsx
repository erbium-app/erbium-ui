// @vitest-environment jsdom
import {
  createComposerQueue,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import ComposerExample from "#composer/variants/overview";

/*
 * The session on an shared session, wired as the docs say: the session status goes in as it is,
 * and `send` starts the prompt.
 */

// jsdom does no layout, which ProseMirror measures to keep the caret in view.
Object.assign(Range.prototype, {
  getBoundingClientRect: () => new DOMRect(),
  getClientRects: () => [],
});

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

Reflect.set(
  globalThis,
  "ResizeObserver",
  class {
    observe = vi.fn<() => void>();
    unobserve = vi.fn<() => void>();
    disconnect = vi.fn<() => void>();
  }
);

Reflect.set(Element.prototype, "getAnimations", () => []);

const queue = createComposerQueue<ComposerMessage<unknown>>();

// A host wired to the session as shared reports it: `session.status` drives the button.
const Chat = () => {
  const [asked, setAsked] = useState(0);
  const [status, setStatus] = useState<"finished" | "working">("finished");

  const session = useComposerSession({
    chat: {
      state: status,
      stop: () => {
        setStatus("finished");
      },
    },
    send: async () => {
      await Promise.resolve();
      setAsked((count) => count + 1);
      setStatus("working");
    },
    queue,
  });

  return (
    <Composer.Root scopeKey="docs" label="Prompt" session={session}>
      <output aria-label="Asked">{asked}</output>
      <Composer.Queue />
      <Composer.Input />
      <Composer.Toolbar />
    </Composer.Root>
  );
};

const write = (text: string) => {
  fireEvent.paste(screen.getByRole("textbox"), {
    clipboardData: {
      files: [],
      getData: (type: string) => (type === "text/plain" ? text : ""),
      types: ["text/plain"],
    },
  });
};

const button = async (name: string) => {
  await screen.findByRole("button", { name });
};

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
    await Promise.resolve();
  });
};

const asked = () => screen.getByLabelText("Asked").textContent;

describe("a composer session on an shared session", () => {
  afterEach(cleanup);

  it("clears the box as the reply begins, and holds the queue after Stop", async () => {
    render(<Chat />);
    await screen.findByRole("textbox");
    write("First");
    await click("Send");
    await button("Stop");
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });
    write("Second");
    await click("Queue");
    await click("Stop");
    await button("Resume queue");

    expect(asked()).toBe("1");

    await click("Resume queue");
    await waitFor(() => {
      expect(asked()).toBe("2");
    });
    await click("Stop");
    await waitFor(() => {
      expect(queue.getSnapshot().items).toStrictEqual([]);
      expect(screen.getByRole("button", { name: "Send" })).toBeDefined();
    });
  });
});

describe("composer overview", () => {
  afterEach(cleanup);

  it("can request approval from a command while preserving the draft", async () => {
    const { container } = render(<ComposerExample />);
    const editor = await screen.findByRole("textbox");

    expect(container.querySelector("kbd")).toBeNull();

    await button("Add to prompt");
    editor.focus();
    write("Check /requests");

    const option = await screen.findByRole("option", {
      name: /Review agent requests/u,
    });

    fireEvent.click(option);
    await button("Allow once");

    expect(editor.textContent?.trim()).toBe("Check");

    await click("Allow once");
    await screen.findByText("What should happen to the old loader?");
  });
});
