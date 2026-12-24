import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf, wait } from "#test/render";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Text } from "./text";

const example = (onOpenChange?: (open: boolean) => void) => (
  <Dialog onOpenChange={onOpenChange}>
    <DialogTrigger render={<Button>Rename</Button>} />
    <DialogPanel testID="panel">
      <DialogHeader>
        <DialogTitle>Rename file</DialogTitle>
        <DialogDescription>Links keep working.</DialogDescription>
      </DialogHeader>
      <DialogContent>
        <Text>Content</Text>
      </DialogContent>
      <DialogFooter>
        <DialogClose render={<Button variant="outline">Cancel</Button>} />
      </DialogFooter>
    </DialogPanel>
  </Dialog>
);

describe("Dialog", () => {
  it("opens from its trigger, titled and described", async () => {
    await renderApp(example());

    expect(screen.queryByText("Rename file")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Rename" }));

    expect(screen.getByRole("heading", { name: "Rename file" })).toBeTruthy();
    expect(screen.getByText("Links keep working.")).toBeTruthy();
    expect(styleOf(screen.getByTestId("panel"))).toMatchObject({
      maxWidth: 384,
      overflow: "hidden",
    });
  });

  it.each(["Close", "Cancel"])("closes from %s", async (name) => {
    const onOpenChange = jest.fn<(...args: unknown[]) => void>();
    await renderApp(example(onOpenChange));
    await fireEvent.press(screen.getByRole("button", { name: "Rename" }));

    await fireEvent.press(screen.getByRole("button", { name }));
    await wait(200);

    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([
      true,
      false,
    ]);
    expect(screen.queryByText("Rename file")).toBeNull();
  });

  it("keeps the title clear of the close button", async () => {
    await renderApp(example());
    await fireEvent.press(screen.getByRole("button", { name: "Rename" }));

    const header = screen.getByText("Rename file").parent;

    expect(styleOf(header!).paddingEnd).toBe(48);
    expect(styleOf(screen.getByRole("button", { name: "Close" })).end).toBe(8);
  });
});
