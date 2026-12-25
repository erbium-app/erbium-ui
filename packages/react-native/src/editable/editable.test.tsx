import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { Editable } from "./index";
import type { EditableRootProps } from "./index";

const example = (props: EditableRootProps = {}) => (
  <Editable.Root defaultValue="Notes" {...props}>
    <Editable.Preview>{(text) => <Text>{text}</Text>}</Editable.Preview>
    <Editable.Input aria-label="Name" />
    <Editable.Submit aria-label="Save" />
    <Editable.Cancel aria-label="Discard" />
  </Editable.Root>
);

const type = async (text: string) => {
  await fireEvent.press(screen.getByRole("button"));
  await fireEvent.changeText(screen.getByLabelText("Name"), text);
};

describe("Editable", () => {
  it.each([{ disabled: true }, { readOnly: true }])(
    "protects a draft when the owner applies %p",
    async (props) => {
      const onSubmit = jest.fn<(value: string) => void>();
      const view = await render(example({ onSubmit }));
      await type("Plans");
      await view.rerender(example({ ...props, onSubmit }));
      const input = screen.getByLabelText("Name");
      expect(input).toHaveProp("editable", false);
      expect(screen.getByLabelText("Save")).toBeDisabled();
      await fireEvent(input, "blur");
      expect(onSubmit).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByLabelText("Discard"));
      expect(screen.getByText("Notes")).toBeTruthy();
    }
  );

  it("commits with the return key once, though the input then blurs", async () => {
    const onSubmit = jest.fn<(value: string) => void>();
    await render(example({ onSubmit }));
    await type("Plans");
    const input = screen.getByLabelText("Name");
    await fireEvent(input, "submitEditing");

    expect(screen.getByText("Plans")).toBeTruthy();
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("discards the draft, also on leaving when that does not commit", async () => {
    await render(example({ submitMode: "enter" }));
    await type("Plans");
    await fireEvent.press(screen.getByRole("button", { name: "Discard" }));

    expect(screen.getByText("Notes")).toBeTruthy();

    await type("Plans");
    await fireEvent(screen.getByLabelText("Name"), "blur");

    expect(screen.getByText("Notes")).toBeTruthy();
  });

  it("keeps editing when the change is refused", async () => {
    await render(
      example({
        onValueChange: (value, details) => {
          if (value === "") {
            details.cancel();
          }
        },
      })
    );
    await type("");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByLabelText("Name")).toBeTruthy();
  });

  it("shows the placeholder, and does not edit while read-only", async () => {
    await render(
      example({ defaultValue: "", placeholder: "Untitled", readOnly: true })
    );

    expect(screen.getByText("Untitled")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
