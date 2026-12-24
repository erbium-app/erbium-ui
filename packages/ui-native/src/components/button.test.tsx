import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { changeTheme, renderApp, styleOf, wait } from "#test/render";

import { Button } from "./button";
import { Icon } from "./icon";

describe("Button", () => {
  it("draws its label in the variant's colour, on the variant's surface", async () => {
    await renderApp(<Button>Save {3} files</Button>);

    const button = screen.getByRole("button", { name: "Save 3 files" });
    const label = screen.getByText("Save 3 files");

    expect(styleOf(button)).toMatchObject({
      flexDirection: "row",
      minHeight: 32,
    });
    expect(styleOf(button).backgroundColor).toMatch(/^#/u);
    expect(styleOf(button).boxShadow).toBeDefined();
    expect(styleOf(button)).not.toHaveProperty("color");
    expect(styleOf(label)).toMatchObject({ color: "#ffffff", fontSize: 12 });
  });

  it("follows the theme", async () => {
    await renderApp(<Button variant="outline">Save</Button>);
    const light = styleOf(screen.getByRole("button")).backgroundColor;

    await changeTheme("dark");

    expect(styleOf(screen.getByRole("button")).backgroundColor).not.toBe(light);
  });

  it("gives an icon its size and colour", async () => {
    await renderApp(
      <Button aria-label="Close" size="icon-sm" variant="error">
        <Icon name="x" testID="icon" />
      </Button>
    );

    const icon = screen.getByTestId("icon", { includeHiddenElements: true });

    expect(icon.props).toMatchObject({ bbHeight: 12, bbWidth: 12 });
  });

  it("takes text classes of its own", async () => {
    await renderApp(<Button className="px-8 text-error">Save</Button>);

    const { paddingHorizontal, paddingLeft } = styleOf(
      screen.getByRole("button")
    );

    expect(paddingHorizontal).toBe(32);
    // React Native would rank it above the horizontal padding.
    expect(paddingLeft).toBeUndefined();
    expect(styleOf(screen.getByText("Save")).color).toBe("#ab5959");
  });

  it("is easy to hit at every size", async () => {
    await renderApp(
      <Button aria-label="More" size="icon-xs">
        <Icon name="x" />
      </Button>
    );

    expect(screen.getByRole("button").props.hitSlop).toEqual({
      bottom: 10,
      left: 10,
      right: 10,
      top: 10,
    });
  });

  it("follows a promise, and ignores presses until it settles", async () => {
    let settle = () => undefined as void;

    const save = jest.fn(async () => {
      await new Promise<void>((resolve) => {
        settle = resolve;
      });
    });

    await renderApp(
      <Button loadingLabel="Saving" onPress={save}>
        Save
      </Button>
    );

    await fireEvent.press(screen.getByRole("button"));

    expect(screen.getByText("Saving")).toBeTruthy();
    expect(screen.getByRole("button").props.accessibilityState).toMatchObject({
      busy: true,
      disabled: true,
    });

    await fireEvent.press(screen.getByRole("button"));

    expect(save).toHaveBeenCalledTimes(1);

    settle();
    await wait(0);

    expect(screen.queryByText("Saving")).toBeNull();

    await wait(1500);

    expect(screen.getByRole("button").props.accessibilityState).toMatchObject({
      busy: false,
      disabled: false,
    });
  });

  it("reports a rejection and can be pressed again", async () => {
    const onActionError = jest.fn<(...args: unknown[]) => void>();

    const save = jest.fn(async () => {
      await Promise.resolve();
      throw new Error("offline");
    });

    await renderApp(
      <Button
        errorLabel="Not saved"
        onActionError={onActionError}
        onPress={save}
      >
        Save
      </Button>
    );

    await fireEvent.press(screen.getByRole("button"));
    await wait(0);

    expect(onActionError).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Not saved")).toBeTruthy();

    await fireEvent.press(screen.getByRole("button"));

    expect(save).toHaveBeenCalledTimes(2);
  });

  it("does nothing while disabled", async () => {
    const onPress = jest.fn<(...args: unknown[]) => void>();
    await renderApp(
      <Button disabled onPress={onPress}>
        Save
      </Button>
    );

    await fireEvent.press(screen.getByRole("button"));

    expect(onPress).not.toHaveBeenCalled();
    expect(styleOf(screen.getByRole("button")).opacity).toBe(0.5);
  });
});
