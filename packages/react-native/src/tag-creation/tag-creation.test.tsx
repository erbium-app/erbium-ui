import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Pressable, Text } from "react-native";

import { Input } from "#input/index";

import { useTagCreation } from "./index";
import type { UseTagCreationOptions } from "./index";

const Example = (options: UseTagCreationOptions) => {
  const { inputProps, rejected, remove, value } = useTagCreation(options);

  return (
    <>
      {value.map((tag) => (
        <Pressable
          aria-label={`Remove ${tag}`}
          key={tag}
          onPress={() => {
            remove(tag);
          }}
          role="button"
        >
          <Text testID="tag">{tag}</Text>
        </Pressable>
      ))}
      <Input {...inputProps} aria-label="Tags" />
      <Text testID="reasons">
        {rejected.map(({ reason }) => reason).join(",")}
      </Text>
    </>
  );
};

const input = () => screen.getByLabelText("Tags");

const tags = () =>
  screen.queryAllByTestId("tag").map(({ props }) => String(props.children));

describe("useTagCreation", () => {
  it("adds a tag at a delimiter, at return and for each pasted item", async () => {
    await render(<Example />);
    await fireEvent.changeText(input(), "red, gre");

    expect(tags()).toEqual(["red"]);
    expect(input().props.value).toBe(" gre");

    await fireEvent(input(), "submitEditing");
    await fireEvent.changeText(input(), "blue\tpink");

    expect(tags()).toEqual(["red", "gre", "blue", "pink"]);
    expect(input().props.value).toBe("");
  });

  it("retains the draft when the owner cancels a submission", async () => {
    await render(
      <Example
        onValueChange={(_next, details) => {
          details.cancel();
        }}
      />
    );
    await fireEvent.changeText(input(), "red");
    await fireEvent(input(), "submitEditing");
    expect(tags()).toEqual([]);
    expect(input()).toHaveDisplayValue("red");
  });

  it("takes tags out", async () => {
    await render(<Example defaultValue={["red", "green", "blue"]} />);
    await fireEvent(input(), "keyPress", { nativeEvent: { key: "Backspace" } });
    await fireEvent.press(screen.getByRole("button", { name: "Remove red" }));

    expect(tags()).toEqual(["green"]);
  });

  it("gives refused text back, and says why", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await render(<Example defaultValue={["red"]} max={1} />);
    await fireEvent.changeText(input(), "red,");

    expect(input().props.value).toBe("");
    expect(announce).toHaveBeenLastCalledWith("red is already added");

    await fireEvent.changeText(input(), "green,");

    expect(input().props.value).toBe("green");
    expect(screen.getByTestId("reasons")).toHaveTextContent("max");
  });
});
