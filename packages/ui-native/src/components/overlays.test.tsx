import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf, wait } from "#test/render";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog";
import { Breadcrumb } from "./breadcrumb";
import { Button } from "./button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "./context-menu";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";
import { Text } from "./text";
import { toast, Toaster } from "./toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

describe("AlertDialog", () => {
  it("asks, and closes on an answer", async () => {
    await renderApp(
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="error">Delete</Button>} />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete file?</AlertDialogTitle>
            <AlertDialogDescription>
              It cannot come back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );

    await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

    expect(screen.getByText("It cannot come back.")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Keep" }));
    await wait(200);

    expect(screen.queryByText("Delete file?")).toBeNull();
  });
});

describe("Menu", () => {
  it("runs an action and closes, submenus included", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Menu>
        <MenuTrigger render={<Button>File</Button>} />
        <MenuContent>
          <MenuCheckboxItem defaultChecked>Autosave</MenuCheckboxItem>
          <MenuSub>
            <MenuSubTrigger>Export</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem onPress={onPress} variant="error">
                PDF
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>
    );

    await fireEvent.press(screen.getByRole("button", { name: "File" }));

    expect(screen.getByRole("checkbox", { name: "Autosave" })).toBeChecked();

    await fireEvent.press(screen.getByText("Export"));

    expect(styleOf(screen.getByText("PDF")).color).toBe("#ab5959");

    await fireEvent.press(screen.getByText("PDF"));
    await wait(200);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Export")).toBeNull();
  });
});

describe("ContextMenu", () => {
  it("opens on a long press, with the menu's own items", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <ContextMenu>
        <ContextMenuTrigger testID="photo">
          <Text>Photo</Text>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <MenuItem onPress={onPress}>Copy</MenuItem>
        </ContextMenuContent>
      </ContextMenu>
    );

    await fireEvent(screen.getByTestId("photo"), "longPress", {
      nativeEvent: { pageX: 40, pageY: 60 },
    });
    await fireEvent.press(screen.getByText("Copy"));
    await wait(200);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Copy")).toBeNull();
  });
});

describe("Popover", () => {
  it("opens beside its trigger", async () => {
    await renderApp(
      <Popover>
        <PopoverTrigger render={<Button>Filters</Button>} />
        <PopoverContent testID="popup">
          <PopoverTitle>Filters for this list</PopoverTitle>
        </PopoverContent>
      </Popover>
    );

    await fireEvent.press(screen.getByRole("button", { name: "Filters" }));

    expect(screen.getByText("Filters for this list")).toBeTruthy();
    expect(styleOf(screen.getByTestId("popup")).width).toBe(288);
  });
});

describe("Tooltip", () => {
  it("shows on a long press and leaves after it", async () => {
    await renderApp(
      <Tooltip>
        <TooltipTrigger render={<Button aria-label="Copy">C</Button>} />
        <TooltipContent>Copy link</TooltipContent>
      </Tooltip>
    );

    await fireEvent(screen.getByRole("button"), "longPress", {
      nativeEvent: {},
    });

    expect(
      screen.getByText("Copy link", { includeHiddenElements: true })
    ).toBeTruthy();

    await fireEvent(screen.getByRole("button"), "pressOut", {
      nativeEvent: {},
    });
    await wait(1600);
    // The layer leaves a frame after what is in it.
    await wait(50);

    expect(
      screen.queryByText("Copy link", { includeHiddenElements: true })
    ).toBeNull();
  });
});

describe("Toaster", () => {
  it("shows a toast from anywhere, with its action", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(<Toaster />);

    await act(async () => {
      toast.add({
        actionProps: { children: "Undo", onPress },
        description: "Moved to the bin.",
        title: "Deleted",
        type: "error",
      });
      await Promise.resolve();
    });

    expect(styleOf(screen.getByText("Deleted")).color).toBe("#8f4545");

    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));

    expect(onPress).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole("button", { name: "Close toast" }));
    await wait(300);

    expect(screen.queryByText("Deleted")).toBeNull();
  });
});

describe("BreadcrumbTrail", () => {
  it("keeps the ends in view and the middle in a menu", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Breadcrumb
        currentPage="Invoice"
        items={[
          { label: "Home", onPress },
          { label: "Billing", onPress },
          { label: "2026", onPress },
        ]}
      />
    );

    expect(screen.getByRole("link", { name: "Home" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "2026" })).toBeTruthy();
    expect(screen.queryByText("Billing")).toBeNull();

    await fireEvent.press(
      screen.getByRole("button", { name: "Show hidden parent pages" })
    );
    await fireEvent.press(screen.getByRole("link", { name: "Billing" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
