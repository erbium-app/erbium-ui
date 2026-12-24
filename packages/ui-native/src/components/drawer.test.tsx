import { describe, expect, it } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf, wait } from "#test/render";

import { Button } from "./button";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerPanel,
  DrawerTitle,
  DrawerTrigger,
} from "./drawer";
import type { DrawerProps } from "./drawer";
import { Text } from "./text";

const example = (props: DrawerProps = {}) => (
  <Drawer {...props}>
    <DrawerTrigger render={<Button>Filter</Button>} />
    <DrawerPanel showCloseButton testID="panel">
      <DrawerHeader>
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerHeader>
      <DrawerContent>
        <Text>Content</Text>
      </DrawerContent>
      <DrawerFooter testID="footer">
        <Button>Apply</Button>
      </DrawerFooter>
    </DrawerPanel>
  </Drawer>
);

describe("Drawer", () => {
  it("opens as tall as its content, and leaves when it has closed", async () => {
    await renderApp(example());
    await fireEvent.press(screen.getByRole("button", { name: "Filter" }));

    expect(screen.getByRole("heading", { name: "Filters" })).toBeTruthy();
    expect(screen.getByTestId("erbium-sheet").props).toMatchObject({
      detents: [0, "content"],
      index: 1,
    });
    expect(styleOf(screen.getByTestId("panel")).flexShrink).toBe(1);

    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    await wait(50);

    expect(screen.queryByText("Content")).toBeNull();
  });

  it("fills its tallest snap point", async () => {
    await renderApp(example({ defaultOpen: true, snapPoints: [0.5, 1] }));

    expect(screen.getByTestId("erbium-sheet").props).toMatchObject({
      detents: [0, "50%", "100%"],
      index: 1,
    });
    expect(styleOf(screen.getByTestId("panel")).flex).toBe(1);
  });

  it("keeps the footer off the bottom edge", async () => {
    await renderApp(example({ defaultOpen: true }));

    expect(styleOf(screen.getByTestId("footer")).paddingBottom).toBe(16);
  });
});
