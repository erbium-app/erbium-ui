import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as React from "react";
import { AccessibilityInfo, Text } from "react-native";

import { AlertDialog } from "#alert-dialog/index";
import { DirectionProvider, useDirection } from "#direction/index";
import { flushFrame, mockBackButton, renderInPortal } from "#test/overlay";

import { Dialog } from "./index";
import type { DialogPortalProps, DialogRootProps } from "./index";

const Example = ({
  portal,
  ...props
}: DialogRootProps & { portal?: DialogPortalProps }) => (
  <Dialog.Root {...props}>
    <Dialog.Trigger>
      <Text>Open</Text>
    </Dialog.Trigger>
    <Dialog.Portal {...portal}>
      <Dialog.Backdrop testID="backdrop" />
      <Dialog.Viewport>
        <Dialog.Popup testID="popup">
          <Dialog.Title>Rename</Dialog.Title>
          <Dialog.Description>Pick a new name.</Dialog.Description>
          <Dialog.Close>
            <Text>Cancel</Text>
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
);

const outside = () =>
  screen.getByTestId("erbium-outside-press", { includeHiddenElements: true });

describe("Dialog", () => {
  it("opens from its trigger and closes from its close button", async () => {
    const onOpenChange =
      jest.fn<NonNullable<DialogRootProps["onOpenChange"]>>();

    await renderInPortal(<Example onOpenChange={onOpenChange} />);

    expect(screen.queryByTestId("popup")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Open" }));

    expect(screen.getByTestId("popup")).toBeOnTheScreen();
    expect(onOpenChange.mock.lastCall?.[1].reason).toBe("trigger-press");

    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    await flushFrame();

    expect(screen.queryByTestId("popup")).toBeNull();
    expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
    expect(onOpenChange.mock.lastCall?.[1].reason).toBe("close-press");
  });

  it("follows the consumer's state while controlled", async () => {
    const onOpenChange = jest.fn<(...args: unknown[]) => void>();

    const view = await renderInPortal(
      <Example onOpenChange={onOpenChange} open={false} />
    );

    await fireEvent.press(screen.getByRole("button", { name: "Open" }));

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("popup")).toBeNull();

    await view.rerenderInPortal(<Example open />);

    expect(screen.getByTestId("popup")).toBeOnTheScreen();
  });

  it("stays open when the change is cancelled", async () => {
    await renderInPortal(
      <Example
        defaultOpen
        onOpenChange={(_open, details) => {
          details.cancel();
        }}
      />
    );
    await fireEvent.press(outside());
    await flushFrame();

    expect(screen.getByTestId("popup")).toBeOnTheScreen();
  });

  it("closes on a press outside, unless told not to", async () => {
    const view = await renderInPortal(
      <Example defaultOpen portal={{ disablePointerDismissal: true }} />
    );

    await fireEvent.press(outside());
    await flushFrame();

    expect(screen.getByTestId("popup")).toBeOnTheScreen();

    await view.rerenderInPortal(<Example defaultOpen />);
    await fireEvent.press(outside());
    await flushFrame();

    expect(screen.queryByTestId("popup")).toBeNull();
  });

  it("closes on the back button and leaves later presses to the app", async () => {
    const back = mockBackButton();

    const onOpenChange =
      jest.fn<NonNullable<DialogRootProps["onOpenChange"]>>();

    await renderInPortal(<Example defaultOpen onOpenChange={onOpenChange} />);

    await expect(back.press()).resolves.toBe(true);
    expect(onOpenChange.mock.lastCall?.[1].reason).toBe("back-button");

    await flushFrame();

    await expect(back.press()).resolves.toBe(false);
  });

  it("closes nested dialogs from the inside out", async () => {
    const back = mockBackButton();

    await renderInPortal(
      <Dialog.Root defaultOpen>
        <Dialog.Portal>
          <Dialog.Popup testID="outer">
            <Dialog.Root defaultOpen>
              <Dialog.Portal>
                <Dialog.Popup testID="inner" />
              </Dialog.Portal>
            </Dialog.Root>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
    await flushFrame();

    expect(screen.getByTestId("inner")).toBeOnTheScreen();
    // The outer dialog is hidden from screen readers while the inner one is open.
    expect(
      screen.queryByTestId("outer", { includeHiddenElements: false })
    ).toBeNull();

    await back.press();
    await flushFrame();

    expect(screen.queryByTestId("inner")).toBeNull();
    expect(
      screen.getByTestId("outer", { includeHiddenElements: false })
    ).toBeOnTheScreen();
  });

  it("closes on the escape gesture", async () => {
    await renderInPortal(<Example defaultOpen />);
    await fireEvent(screen.getByTestId("popup"), "accessibilityEscape");
    await flushFrame();

    expect(screen.queryByTestId("popup")).toBeNull();
  });

  it("tells screen readers what it is and hides the app behind it", async () => {
    await renderInPortal(<Example defaultOpen />);
    const popup = screen.getByTestId("popup");

    expect(popup).toHaveProp("role", "dialog");
    expect(popup).toHaveProp("accessibilityViewIsModal", true);
    expect(popup.props["aria-labelledby"]).toBe(
      screen.getByText("Rename").props.id
    );
    expect(
      screen.queryByText("Open", { includeHiddenElements: false })
    ).toBeNull();
    expect(
      screen.getByText("Rename", { includeHiddenElements: false })
    ).toBeOnTheScreen();
  });

  it("moves accessibility focus in, and back out when it closes", async () => {
    const send = jest.mocked(AccessibilityInfo.sendAccessibilityEvent);
    send.mockClear();
    await renderInPortal(<Example />);
    await fireEvent.press(screen.getByRole("button", { name: "Open" }));
    await flushFrame();

    expect(send).toHaveBeenCalledTimes(1);

    await fireEvent.press(outside());
    await flushFrame();
    await flushFrame();

    expect(send).toHaveBeenCalledTimes(2);
  });

  it("reports whether it is expanded and disabled on the trigger", async () => {
    await renderInPortal(
      <Dialog.Root>
        <Dialog.Trigger disabled>
          <Text>Open</Text>
        </Dialog.Trigger>
      </Dialog.Root>
    );
    const trigger = screen.getByRole("button");

    expect(trigger).toBeDisabled();
    expect(trigger).toBeCollapsed();
  });

  it("carries the reading direction and listed contexts into the portal", async () => {
    const Name = React.createContext("none");

    const Probe = () => (
      <Text>
        {useDirection()} {React.useContext(Name)}
      </Text>
    );

    await renderInPortal(
      <DirectionProvider direction="rtl">
        <Name.Provider value="carried">
          <Dialog.Root defaultOpen>
            <Dialog.Portal contexts={[Name]}>
              <Dialog.Popup>
                <Probe />
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </Name.Provider>
      </DirectionProvider>
    );

    expect(screen.getByText("rtl carried")).toBeOnTheScreen();
  });

  it("explains a missing provider", async () => {
    jest.spyOn(console, "error").mockReturnValue(undefined);

    await expect(render(<Example defaultOpen />)).rejects.toThrow(
      "PortalProvider"
    );
  });

  it("renders another element with the part's behaviour", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderInPortal(
      <Dialog.Root>
        <Dialog.Trigger render={<Text onPress={onPress} />}>
          Open
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Popup testID="popup" />
        </Dialog.Portal>
      </Dialog.Root>
    );
    await act(async () => {
      await fireEvent.press(screen.getByText("Open"));
    });

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("popup")).toBeOnTheScreen();
  });
});

describe("AlertDialog", () => {
  it("ignores a press outside but declines on back", async () => {
    const back = mockBackButton();

    await renderInPortal(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Portal>
          <AlertDialog.Popup testID="popup" />
        </AlertDialog.Portal>
      </AlertDialog.Root>
    );

    expect(screen.getByTestId("popup")).toHaveProp("role", "alertdialog");

    await fireEvent.press(outside());
    await flushFrame();

    expect(screen.getByTestId("popup")).toBeOnTheScreen();

    await back.press();
    await flushFrame();

    expect(screen.queryByTestId("popup")).toBeNull();
  });
});
