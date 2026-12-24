import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen, within } from "@testing-library/react-native";

import { renderApp, styleOf } from "#test/render";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./select";

const example = (onValueChange?: (value: string | null) => void) => (
  <Select onValueChange={onValueChange}>
    <SelectTrigger aria-label="Fruit">
      <SelectValue placeholder="Pick a fruit" />
    </SelectTrigger>
    <SelectContent>
      <SelectGroup>
        <SelectLabel>Fruit</SelectLabel>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="pear">Pear</SelectItem>
      </SelectGroup>
    </SelectContent>
  </Select>
);

describe("Select", () => {
  it("shows a muted placeholder, then the choice", async () => {
    const onValueChange = jest.fn<(...args: unknown[]) => void>();
    await renderApp(example(onValueChange));

    const trigger = screen.getByLabelText("Fruit");
    const muted = styleOf(screen.getByText("Pick a fruit")).color;

    await fireEvent.press(trigger);
    await fireEvent.press(screen.getByText("Pear"));

    expect(onValueChange.mock.calls[0]?.[0]).toBe("pear");

    const value = within(screen.getByLabelText("Fruit")).getByText("Pear");

    expect(styleOf(value).color).not.toBe(muted);
  });

  it("marks the choice in the list", async () => {
    await renderApp(example());
    await fireEvent.press(screen.getByLabelText("Fruit"));
    await fireEvent.press(screen.getByText("Pear"));
    await fireEvent.press(screen.getByLabelText("Fruit"));

    const [apple, pear] = ["Apple", "Pear"].map((name) =>
      screen.getByRole("option", { name })
    );

    expect(pear!.props.accessibilityState).toMatchObject({ selected: true });
    expect(styleOf(pear!).backgroundColor).toBeDefined();
    expect(styleOf(apple!).backgroundColor).toBeUndefined();
  });
});
