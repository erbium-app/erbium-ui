import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { createFlow } from "./index";
import { createStepperStore } from "./store";

const flow = () => createFlow([{ id: "a" }, { id: "b" }, { id: "c" }]);

describe(createStepperStore, () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("reports a throwing onValueChange and stays usable", async () => {
    vi.useFakeTimers();

    const store = createStepperStore(flow());
    const listener = vi.fn<() => void>();
    const failure = new Error("callback");
    let calls = 0;

    store.subscribe(listener);
    store.setCallbacks({
      onValueChange: () => {
        calls += 1;

        if (calls === 1) {
          throw failure;
        }
      },
    });

    await store.next();

    expect(() => vi.runAllTimers()).toThrow(failure);
    expect(store.get().state.current).toBe("b");
    expect(listener).toHaveBeenCalledWith();

    await store.next();

    expect(store.get().state.current).toBe("c");
  });

  it("settles a move whose onValueChange starts another move", async () => {
    const store = createStepperStore(flow());
    let second: Promise<unknown> | null = null;

    store.setCallbacks({
      onValueChange: (value) => {
        if (value === "b") {
          second = store.next();
        }
      },
    });

    const first = await store.next();

    expect(first).toStrictEqual({ accepted: true, from: "a", to: "b" });
    await expect(second).resolves.toStrictEqual({
      accepted: true,
      from: "b",
      to: "c",
    });
    expect(store.get().state.current).toBe("c");
  });
});
