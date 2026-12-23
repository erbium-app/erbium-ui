import { act, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Field, FieldDescription, FieldError } from "#components/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "#components/input-group";

const animate = vi.fn<Element["animate"]>();

const composer = (stashed: boolean, errors: string[] = []) => (
  <Field>
    {stashed && <output>1 stashed</output>}
    <InputGroup>
      <textarea defaultValue="Draft" />
      <InputGroupAddon align="block-end">
        <InputGroupButton>Send</InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
    <FieldError errors={errors} />
  </Field>
);

/** Mutations and the observers of them are delivered in a microtask. */
const delivered = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe("a field", () => {
  beforeEach(() => {
    Object.assign(Element.prototype, { animate, getAnimations: () => [] });
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    Reflect.deleteProperty(Element.prototype, "getAnimations");
    animate.mockReset();
  });

  it("keeps a composer's toolbar whole when a stash chip arrives and leaves", async () => {
    const { rerender } = render(composer(false));
    // Stashing empties the editor first, then adds the chip.
    screen.getByRole<HTMLTextAreaElement>("textbox").value = "";
    await delivered();
    rerender(composer(true));
    await delivered();
    rerender(composer(false));
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("stays still on a change that shows nothing, however its dialog is drawn", async () => {
    let scale = 0.95;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      () => new DOMRect(0, 0, 100 * scale, 60 * scale)
    );
    render(composer(false));
    scale = 1;
    screen.getByRole("textbox").toggleAttribute("data-touched", true);
    await delivered();
    vi.restoreAllMocks();

    expect(animate).not.toHaveBeenCalled();
  });

  it("shows an error as one child it can clip to its room", async () => {
    const { rerender } = render(composer(false));
    rerender(composer(false, ["Write a prompt."]));
    await delivered();

    const error = screen.getByRole("alert");

    expect(error.textContent).toBe("Write a prompt.");
    expect(error.children).toHaveLength(1);
    expect(error.className).toContain("grid-rows-[1fr]");

    rerender(composer(false));
    await vi.waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });

  it("shows the control's own message without children", async () => {
    render(
      <Field invalid>
        <FieldDescription>Help</FieldDescription>
        <FieldError match>Required</FieldError>
      </Field>
    );
    await delivered();

    expect(screen.getByRole("alert").textContent).toBe("Required");
  });
});
