import { describe, expect, it, jest } from "@jest/globals";

import { createPortalStore } from "./portal-store";

const createStore = () => {
  const queue: (() => void)[] = [];

  const store = createPortalStore((callback) => {
    queue.push(callback);

    return () => {
      queue.splice(queue.indexOf(callback), 1);
    };
  });

  return {
    runFrame: () => {
      for (const callback of queue.splice(0)) {
        callback();
      }
    },
    store,
  };
};

describe(createPortalStore, () => {
  it("keeps a layer for one frame after it leaves", () => {
    const { runFrame, store } = createStore();
    store.mount("a", "A");
    store.unmount("a");

    expect(store.getSnapshot().layers).toMatchObject([
      { key: "a", leaving: true },
    ]);

    runFrame();

    expect(store.getSnapshot().layers).toHaveLength(0);
  });

  it("keeps a layer that comes back within the frame", () => {
    const { runFrame, store } = createStore();
    store.mount("a", "A");
    store.unmount("a");
    store.mount("a", "A again");
    runFrame();

    expect(store.getSnapshot().layers).toMatchObject([
      { leaving: false, node: "A again" },
    ]);
  });

  it("tracks the last modal layer and ignores one that is leaving", () => {
    const { store } = createStore();
    store.mount("dialog", null, { modal: true });
    store.mount("tooltip", null);
    store.mount("menu", null, { modal: true });

    expect(store.getSnapshot().modalIndex).toBe(2);

    store.unmount("menu");

    expect(store.getSnapshot().modalIndex).toBe(0);
  });

  it("keeps topmost layers last whatever opens after them", () => {
    const { store } = createStore();
    store.mount("toasts", null, { topmost: true });
    store.mount("dialog", null);

    expect(store.getSnapshot().layers.map(({ key }) => key)).toEqual([
      "dialog",
      "toasts",
    ]);
  });

  it("tells subscribers until they leave", () => {
    const { store } = createStore();
    const listener = jest.fn<(...args: unknown[]) => void>();
    const unsubscribe = store.subscribe(listener);
    store.mount("a", null);
    unsubscribe();
    store.mount("b", null);

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
