// The change-theme module drives a document view transition, which jsdom lacks.
import { once } from "node:events";

import { fireEvent } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { animateThemeChange } from "#lib/change-theme";

/** A transition that stays running until it is skipped. */
const startViewTransition = () => {
  const skipped = new EventTarget();
  const finished = once(skipped, "skip");

  const skipTransition = vi.fn<() => void>(() => {
    skipped.dispatchEvent(new Event("skip"));
  });

  Object.assign(document, {
    startViewTransition: ({ update }: { update: () => void }) => {
      // The browser runs the callback after returning the transition.
      const ready = Promise.resolve().then(update);

      return {
        finished,
        ready,
        skipTransition,
        updateCallbackDone: ready,
      };
    },
  });

  return skipTransition;
};

/** A toggle spanning 10,10 to 30,30 that flips a flag through the animated change. */
const renderToggle = () => {
  const state = { dark: false };
  const button = document.createElement("button");
  button.getBoundingClientRect = () => new DOMRect(10, 10, 20, 20);

  const toggle = async () => {
    await animateThemeChange(
      () => {
        state.dark = !state.dark;
      },
      { origin: button }
    );
  };

  button.addEventListener("click", () => {
    void toggle();
  });
  document.body.append(button);

  return { state, toggle };
};

const clickRoot = (position: number) => {
  fireEvent.click(document.documentElement, {
    clientX: position,
    clientY: position,
  });
};

describe("theme transition", () => {
  beforeEach(() => {
    vi.stubGlobal("CSS", { supports: () => true });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(document.documentElement, "matches").mockReturnValue(false);
    Object.assign(document.documentElement, {
      animate: vi.fn<() => void>(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, "startViewTransition");
    Reflect.deleteProperty(document.documentElement, "animate");
    document.body.replaceChildren();
  });

  it("switches back when a click over the origin lands on the root", async () => {
    const skipTransition = startViewTransition();
    const { state, toggle } = renderToggle();
    const running = toggle();
    await Promise.resolve();

    clickRoot(20);
    await running;

    expect(state.dark).toBeFalsy();
    expect(skipTransition).toHaveBeenCalledWith();
  });

  it("only ends the animation for a click elsewhere", async () => {
    const skipTransition = startViewTransition();
    const { state, toggle } = renderToggle();
    const running = toggle();
    await Promise.resolve();

    clickRoot(200);
    await running;

    expect(state.dark).toBeTruthy();
    expect(skipTransition).toHaveBeenCalledWith();
  });

  it("stops listening once the animation is over", async () => {
    const skipTransition = startViewTransition();
    const { state, toggle } = renderToggle();
    const running = toggle();
    await Promise.resolve();
    skipTransition();
    await running;
    skipTransition.mockClear();

    clickRoot(20);

    expect(state.dark).toBeTruthy();
    expect(skipTransition).not.toHaveBeenCalled();
  });
});
