import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { Control } from "#components/control";
import { Form, useAppForm } from "#components/form";
import { Input, SlugInput, slugify } from "#components/input";
import { InputGroupInput, InputGroupTextarea } from "#components/input-group";
import { Textarea } from "#components/textarea";

const Probe = () => {
  const form = useAppForm({ defaultValues: { slug: "" } });

  return (
    <Form form={form}>
      <form.AppField name="slug">
        {(field) => <field.SlugField label="Slug" />}
      </form.AppField>
      <form.Subscribe selector={(state) => state.values.slug}>
        {(slug) => <output aria-label="Form value">{slug}</output>}
      </form.Subscribe>
    </Form>
  );
};

describe("input normalization", () => {
  it("keeps a word boundary while typing and normalizes pasted text in the form", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    const input = screen.getByRole<HTMLInputElement>("textbox");

    await user.type(input, "My ");

    expect(input.value).toBe("my-");

    await user.paste(" New__Project! 42");

    expect(input.value).toBe("my-new-project-42");
    expect(screen.getByLabelText("Form value").textContent).toBe(input.value);
  });

  it("preserves the caret after inserting a separator in the middle", async () => {
    const user = userEvent.setup();
    render(<SlugInput defaultValue="ab" />);
    const input = screen.getByRole<HTMLInputElement>("textbox");

    await user.click(input);
    input.setSelectionRange(1, 1);
    await user.keyboard(" X");

    expect(input.value).toBe("a-xb");
    expect(input.selectionStart).toBe(3);
  });

  it("leaves composition intact until commit", () => {
    render(<Probe />);
    const input = screen.getByRole<HTMLInputElement>("textbox");
    fireEvent.compositionStart(input);
    fireEvent.input(input, { target: { value: "A B" } });

    expect(input.value).toBe("A B");

    fireEvent.compositionEnd(input);

    expect(input.value).toBe("a-b");
    expect(screen.getByLabelText("Form value").textContent).toBe("a-b");
  });

  it("normalizes before both change callbacks and leaves ordinary inputs alone", () => {
    const change = vi.fn<(value: string) => void>();
    const valueChange = vi.fn<(value: string) => void>();
    render(
      <>
        <Input
          normalize={slugify}
          onChange={(event) => {
            change(event.target.value);
          }}
          onValueChange={valueChange}
        />
        <Input />
      </>
    );
    const inputs = screen.getAllByRole<HTMLInputElement>("textbox");

    for (const input of inputs) {
      fireEvent.change(input, { target: { value: "  HELLO World" } });
    }

    expect(change).toHaveBeenCalledWith("hello-world");
    expect(valueChange).toHaveBeenCalledWith("hello-world", expect.anything());
    expect(inputs.at(1)?.value).toBe("  HELLO World");
  });

  it("shares the formatter with grouped, multiline and settings controls", () => {
    const props = {
      normalize: (value: string) => value.toUpperCase(),
      onValueChange: vi.fn<(value: string) => void>(),
    };

    render(
      <>
        <InputGroupInput {...props} />
        <Textarea {...props} />
        <InputGroupTextarea {...props} />
        <Control.Text {...props} label="Code" />
        <Control.Textarea {...props} label="Codes" />
      </>
    );

    for (const input of screen.getAllByRole("textbox")) {
      fireEvent.change(input, { target: { value: "abc" } });
    }

    expect(
      props.onValueChange.mock.calls.map(([value]) => value)
    ).toStrictEqual(Array.from({ length: 5 }, () => "ABC"));
  });
});
