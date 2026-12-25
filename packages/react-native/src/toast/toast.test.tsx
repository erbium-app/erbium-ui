import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { Dialog } from "#dialog/index";
import { flushFrame, renderInPortal } from "#test/overlay";

import { createToastManager, Toast, useToastManager } from "./index";

const Toasts = () =>
  useToastManager().toasts.map((toast) => (
    <Toast.Root key={toast.id} testID={toast.id} toast={toast}>
      <Toast.Title />
      <Toast.Description />
      <Toast.Action />
      <Toast.Close aria-label={`Close ${toast.id}`} />
    </Toast.Root>
  ));

const setup = async (props: { limit?: number } = {}) => {
  const manager = createToastManager();

  await renderInPortal(
    <Toast.Provider toastManager={manager} {...props}>
      <Text>App</Text>
      <Toast.Portal>
        <Toast.Viewport>
          <Toasts />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );

  return manager;
};

const wait = async (milliseconds: number) => {
  await act(async () => {
    jest.advanceTimersByTime(milliseconds);
    await Promise.resolve();
  });
};

const run = async (action: () => void) => {
  await act(async () => {
    action();
    await Promise.resolve();
  });
};

describe("Toast", () => {
  it("shows, announces, and closes after its time", async () => {
    const manager = await setup();
    const onClose = jest.fn<(...args: unknown[]) => void>();
    await run(() => {
      manager.add({
        description: "In Drafts",
        id: "a",
        title: "Saved",
        onClose,
      });
    });

    expect(screen.getByText("Saved")).toBeOnTheScreen();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      "Saved. In Drafts"
    );

    await wait(4900);

    expect(screen.getByText("Saved")).toBeOnTheScreen();

    await wait(200);

    expect(screen.queryByText("Saved")).toBeNull();
    expect(onClose).toHaveBeenCalledWith("timeout");
  });

  it("keeps a toast that asks for an answer", async () => {
    const manager = await setup();
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await run(() => {
      manager.add({
        actionProps: { children: <Text>Undo</Text>, onPress },
        id: "a",
        title: "Deleted",
      });
    });
    await wait(60_000);
    await fireEvent.press(screen.getByText("Undo"));

    expect(onPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText("Close a"));

    expect(screen.queryByText("Deleted")).toBeNull();
  });

  it("starts the time over when a toast is updated", async () => {
    const manager = await setup();
    await run(() => {
      manager.add({ id: "a", title: "One" });
    });
    await wait(4000);
    await run(() => {
      manager.update("a", { title: "Two" });
    });
    await wait(4000);

    expect(screen.getByText("Two")).toBeOnTheScreen();

    await wait(1100);

    expect(screen.queryByText("Two")).toBeNull();
  });

  it("holds older toasts out of view past the limit, with their time stopped", async () => {
    const manager = await setup({ limit: 1 });
    await run(() => {
      manager.add({ id: "a", title: "One" });
      manager.add({ id: "b", title: "Two" });
    });

    expect(
      screen.queryByText("One", { includeHiddenElements: false })
    ).toBeNull();

    await wait(5100);

    expect(screen.queryByText("Two")).toBeNull();
    expect(
      screen.getByText("One", { includeHiddenElements: false })
    ).toBeOnTheScreen();
  });

  it("keeps an explicit id separate from generated ids", () => {
    const manager = createToastManager();
    manager.add({ id: "toast-1", title: "First" });
    expect(manager.add({ title: "Second" })).not.toBe("toast-1");
    expect(manager.getSnapshot()).toHaveLength(2);
  });

  it("ignores stale results after a toast id is reused", async () => {
    const manager = createToastManager();

    const pending = manager.promise(Promise.resolve(1), {
      error: "Failed",
      loading: { id: "save", title: "Saving" },
      success: "Saved",
    });

    manager.close("save");
    manager.add({ id: "save", title: "New request" });
    await expect(pending).resolves.toBe(1);
    expect(manager.getSnapshot()[0]?.title).toBe("New request");
  });

  it("follows a promise to success and to failure", async () => {
    const manager = await setup();

    const texts = {
      error: "Failed",
      loading: "Saving",
      success: (name: string) => `Saved ${name}`,
    };

    let resolve: (name: string) => void = () => {};

    await run(() => {
      void manager.promise(
        new Promise<string>((done) => {
          resolve = done;
        }),
        texts
      );
    });
    await wait(60_000);

    expect(screen.getByText("Saving")).toBeOnTheScreen();

    await run(() => {
      resolve("notes");
    });

    expect(screen.getByText("Saved notes")).toBeOnTheScreen();

    const onError = jest.fn<(...args: unknown[]) => void>();
    await run(() => {
      manager
        .promise(Promise.reject(new Error("offline")), texts)
        .catch(onError);
    });
    await run(() => {});

    expect(onError).toHaveBeenCalledWith(new Error("offline"));
    expect(screen.getByText("Failed")).toBeOnTheScreen();
  });

  it("goes on a swipe, and springs back from a short one", async () => {
    const manager = await setup();
    await run(() => {
      manager.add({ id: "a", title: "Saved" });
    });

    // The gesture belongs to the animated view around the toast.
    const at = (pageY: number, timestamp: number) => ({
      nativeEvent: { pageX: 0, pageY, timestamp },
    });

    const swipe = async (to: number) => {
      const toast = screen.getByTestId("a");
      await fireEvent(toast, "startShouldSetResponderCapture", at(100, 0));
      await fireEvent(toast, "responderGrant", at(100, 0));
      await fireEvent(toast, "responderMove", at(to, 900));
      await fireEvent(toast, "responderRelease", at(to, 900));
      await wait(1000);
    };

    await swipe(80);

    expect(screen.getByText("Saved")).toBeOnTheScreen();

    // Down is not one of its directions.
    await swipe(300);

    expect(screen.getByText("Saved")).toBeOnTheScreen();

    await swipe(20);

    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("stays reachable for screen readers over an open dialog", async () => {
    const manager = createToastManager();
    await renderInPortal(
      <Toast.Provider toastManager={manager}>
        <Toast.Portal>
          <Toast.Viewport>
            <Toasts />
          </Toast.Viewport>
        </Toast.Portal>
        <Dialog.Root defaultOpen>
          <Dialog.Portal>
            <Dialog.Popup />
          </Dialog.Portal>
        </Dialog.Root>
      </Toast.Provider>
    );
    await run(() => {
      manager.add({ title: "Saved" });
    });
    await flushFrame();

    expect(
      screen.getByText("Saved", { includeHiddenElements: false })
    ).toBeOnTheScreen();
  });
});
