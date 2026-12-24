import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, screen } from "@testing-library/react-native";
import * as React from "react";
import { Keyboard, Text, View } from "react-native";

import { placeViews } from "#test/layout";
import { flushFrame, mockBackButton, renderInPortal } from "#test/overlay";

import { toDetents } from "./core";
import { Drawer, useDrawerSheet } from "./index";
import type { DrawerRootProps, DrawerSheet } from "./index";

let sheet: DrawerSheet;

/** Stands in for the library that draws the sheet, and keeps what it was given. */
const Sheet = ({ children }: { children: React.ReactElement }) => {
  const own = useDrawerSheet();

  React.useLayoutEffect(() => {
    sheet = own;
  });

  return <View>{children}</View>;
};

const example = (props: DrawerRootProps = {}) => (
  <Drawer.Root {...props}>
    <Drawer.Trigger testID="trigger" />
    <Drawer.Portal>
      <Drawer.Backdrop />
      <Drawer.Viewport testID="viewport">
        <Sheet>
          <Drawer.Popup testID="popup">
            <Drawer.Title>Filters</Drawer.Title>
            <Drawer.Close testID="close" />
            <Text>Content</Text>
          </Drawer.Popup>
        </Sheet>
      </Drawer.Viewport>
    </Drawer.Portal>
  </Drawer.Root>
);

const report = async (event: "onIndexChange" | "onSettle", index: number) => {
  await act(async () => {
    sheet[event](index);
    await Promise.resolve();
  });
};

describe(toDetents, () => {
  it("reads shares, points and percentages, closed first", () => {
    expect(toDetents(undefined)).toEqual([0, "content"]);
    expect(toDetents([0.55, "60%", "320px", 480, 1])).toEqual([
      0,
      "55%",
      "60%",
      320,
      480,
      "100%",
    ]);
  });

  it("names a point it cannot read", () => {
    expect(() => toDetents(["10rem"])).toThrow('"10rem"');
  });
});

describe("Drawer", () => {
  it("stays on screen until the sheet has settled closed", async () => {
    await renderInPortal(example());
    await fireEvent.press(screen.getByTestId("trigger"));

    expect(sheet).toMatchObject({ detents: [0, "content"], index: 1 });
    expect(screen.getByTestId("popup")).toHaveProp("role", "dialog");

    await fireEvent.press(screen.getByTestId("close"));

    expect(sheet.index).toBe(0);
    expect(screen.getByText("Content")).toBeTruthy();

    await report("onSettle", 0);
    await flushFrame();

    expect(screen.queryByText("Content")).toBeNull();
  });

  it("closes on a swipe, a press outside and the back button", async () => {
    const back = mockBackButton();

    const onOpenChange =
      jest.fn<NonNullable<DrawerRootProps["onOpenChange"]>>();

    await renderInPortal(example({ onOpenChange, open: true }));

    await report("onIndexChange", 0);
    await fireEvent.press(
      screen.getByTestId("erbium-outside-press", {
        includeHiddenElements: true,
      })
    );
    await back.press();

    expect(
      onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])
    ).toEqual([
      [false, "swipe"],
      [false, "outside-press"],
      [false, "back-button"],
    ]);
  });

  it("brings the sheet back when a swipe is refused", async () => {
    await renderInPortal(
      example({
        defaultOpen: true,
        onOpenChange: (_open, details) => {
          details.cancel();
        },
      })
    );

    await report("onIndexChange", 0);

    expect(sheet.index).toBe(0);

    await flushFrame();

    expect(sheet.index).toBe(1);
    expect(screen.getByText("Content")).toBeTruthy();
  });

  it("moves between snap points and reports them", async () => {
    const onSnapPointChange =
      jest.fn<NonNullable<DrawerRootProps["onSnapPointChange"]>>();

    await renderInPortal(
      example({
        defaultOpen: true,
        defaultSnapPoint: 1,
        onSnapPointChange,
        snapPoints: [0.5, 1],
      })
    );

    expect(sheet).toMatchObject({ detents: [0, "50%", "100%"], index: 2 });

    await report("onIndexChange", 1);

    expect(sheet.index).toBe(1);
    expect(onSnapPointChange.mock.calls[0]?.[0]).toBe(0.5);
  });

  it("makes room for the keyboard", async () => {
    placeViews({});
    const listeners: Record<string, (event: never) => void> = {};
    jest.spyOn(Keyboard, "addListener").mockImplementation((name, listener) => {
      listeners[name] = (event) => {
        listener(event);
      };

      return { remove: () => {} };
    });
    await renderInPortal(example({ defaultOpen: true }));
    await fireEvent(screen.getByTestId("viewport").parent!, "layout", {});

    await act(async () => {
      const show = listeners.keyboardWillShow ?? listeners.keyboardDidShow;
      show?.({ endCoordinates: { screenY: 500 } } as never);
      await Promise.resolve();
    });

    expect(screen.getByTestId("viewport").parent).toHaveStyle({
      paddingBottom: 300,
    });
    expect(screen.getByTestId("viewport")).toHaveProp("data-keyboard", true);
  });

  it("takes the keyboard along when it closes", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss").mockReturnValue();
    await renderInPortal(example({ defaultOpen: true }));

    expect(dismiss).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("close"));

    expect(dismiss).toHaveBeenCalledTimes(1);
    dismiss.mockRestore();
  });
});
