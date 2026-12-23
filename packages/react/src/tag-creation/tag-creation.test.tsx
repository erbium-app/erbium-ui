import { Combobox } from "@base-ui/react/combobox";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useTagCreation } from "./index";
import type { TagRejection, UseTagCreationOptions } from "./index";

interface TagsProps extends UseTagCreationOptions {
  items?: string[];
}

const Tags = ({ items, ...options }: TagsProps) => {
  const tags = useTagCreation(options);

  return (
    <Combobox.Root multiple items={items} {...tags.rootProps}>
      <Combobox.Chips>
        {tags.value.map((tag) => (
          <Combobox.Chip key={tag} data-testid="chip">
            {tag}
            <Combobox.ChipRemove aria-label={`Remove ${tag}`} />
          </Combobox.Chip>
        ))}
        <Combobox.Input aria-label="Tags" {...tags.inputProps} />
      </Combobox.Chips>
      {items === undefined ? null : (
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {(item: string) => (
                  <Combobox.Item key={item} value={item}>
                    {item}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      )}
      <output>{tags.announcement}</output>
      <ul aria-label="Refused">
        {tags.rejected.map((rejection) => (
          <li key={rejection.tag}>{rejection.reason}</li>
        ))}
      </ul>
    </Combobox.Root>
  );
};

const input = () => screen.getByLabelText<HTMLInputElement>("Tags");

const chips = () =>
  screen.queryAllByTestId("chip").map((chip) => chip.textContent);

const refused = () => screen.getByLabelText("Refused").textContent;

const paste = (text: string) => {
  fireEvent.paste(input(), {
    clipboardData: { getData: () => text },
  });
};

describe("useTagCreation in a combobox", () => {
  it("adds the typed text on Enter and clears the input", async () => {
    const user = userEvent.setup();

    render(<Tags />);
    await user.type(input(), "react{Enter}");

    expect(chips()).toStrictEqual(["react"]);
    expect(input().value).toBe("");
    expect(screen.getByRole("status").textContent).toBe("Added react");
  });

  it("adds a tag at each typed delimiter", async () => {
    const user = userEvent.setup();

    render(<Tags delimiters={[",", " "]} />);
    await user.type(input(), "react,vue sv");

    expect(chips()).toStrictEqual(["react", "vue"]);
    expect(input().value).toBe("sv");
  });

  it("splits a pasted list and reports what it rejected", () => {
    const onReject = vi.fn<(rejections: TagRejection[]) => void>();

    render(<Tags defaultValue={["a"]} max={3} onReject={onReject} />);
    paste("a, b\nc\nd");

    expect(chips()).toStrictEqual(["a", "b", "c"]);
    expect(onReject).toHaveBeenCalledWith([
      { reason: "duplicate", source: "paste", tag: "a", text: "a" },
      { reason: "max", source: "paste", tag: "d", text: "d" },
    ]);
    expect(screen.getByRole("status").textContent).toBe(
      "Added b, c. a is already added. Limit of 3 reached, remove a tag to add more"
    );
  });

  it("keeps an invalid pasted item in the input to fix", () => {
    render(<Tags validate={(tag) => tag.includes("@")} />);
    paste("a@x.io\nnoor\nb@x.io");

    expect(chips()).toStrictEqual(["a@x.io", "b@x.io"]);
    expect(input().value).toBe("noor");
  });

  it("holds the last action's refusals until an action refuses none", async () => {
    const user = userEvent.setup();
    render(<Tags defaultValue={["react"]} />);
    await user.type(input(), "react,");

    expect(refused()).toBe("duplicate");

    await user.type(input(), "vue,");

    expect(refused()).toBe("");
  });

  it("leaves a single pasted value to the input", () => {
    render(<Tags />);
    paste("design system");

    expect(chips()).toStrictEqual([]);
  });

  it("keeps rejected text in the input so it can be fixed", async () => {
    const user = userEvent.setup();

    render(<Tags validate={(tag) => tag.includes("@")} />);
    await user.type(input(), "noor{Enter}");

    expect(chips()).toStrictEqual([]);
    expect(input().value).toBe("noor");
    expect(screen.getByRole("status").textContent).toBe("noor is not valid");
  });

  it("clears a duplicate, which is already a tag", async () => {
    const user = userEvent.setup();

    render(<Tags defaultValue={["react"]} delimiters={[",", " "]} />);
    await user.type(input(), "react vu");

    expect(chips()).toStrictEqual(["react"]);
    expect(input().value).toBe("vu");
    expect(screen.getByRole("status").textContent).toBe(
      "react is already added"
    );
  });

  it("does not submit a form when Enter adds a tag", async () => {
    const user = userEvent.setup();

    const onSubmit = vi.fn<(event: React.SubmitEvent<HTMLFormElement>) => void>(
      (event) => {
        event.preventDefault();
      }
    );

    render(
      <form onSubmit={onSubmit}>
        <Tags />
      </form>
    );
    await user.type(input(), "react{Enter}");

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("keeps the draft on blur by default", async () => {
    const user = userEvent.setup();

    render(<Tags />);
    await user.type(input(), "react");
    await user.tab();

    expect(chips()).toStrictEqual([]);
    expect(input().value).toBe("react");
  });

  it("commits or discards the draft on blur when asked", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Tags blurBehavior="commit" />);

    await user.type(input(), "react");
    await user.tab();

    expect(chips()).toStrictEqual(["react"]);

    unmount();
    render(<Tags blurBehavior="discard" />);
    await user.type(input(), "react");
    await user.tab();

    expect(chips()).toStrictEqual([]);
    expect(input().value).toBe("");
  });

  it("reports chip removals from the combobox", async () => {
    const user = userEvent.setup();

    const onValueChange =
      vi.fn<NonNullable<UseTagCreationOptions["onValueChange"]>>();

    render(<Tags defaultValue={["a", "b"]} onValueChange={onValueChange} />);
    await user.click(screen.getByLabelText("Remove a"));

    expect(chips()).toStrictEqual(["b"]);
    expect(onValueChange).toHaveBeenCalledWith(
      ["b"],
      expect.objectContaining({ added: [], removed: ["a"] })
    );
    expect(screen.getByRole("status").textContent).toBe("Removed a");
  });

  it("keeps the tags when onValueChange cancels", async () => {
    const user = userEvent.setup();

    render(
      <Tags
        onValueChange={(_value, details) => {
          details.cancel();
        }}
      />
    );
    await user.type(input(), "react{Enter}");

    expect(chips()).toStrictEqual([]);
  });

  it("picks the highlighted suggestion on Enter instead of the typed text", async () => {
    const user = userEvent.setup();

    render(<Tags items={["React", "Remix"]} />);
    await user.type(input(), "Re{ArrowDown}{Enter}");

    expect(chips()).toStrictEqual(["React"]);
  });

  it("adds the typed text when no suggestion is highlighted", async () => {
    const user = userEvent.setup();

    render(<Tags items={["React", "Remix"]} />);
    await user.type(input(), "Solid{Enter}");

    expect(chips()).toStrictEqual(["Solid"]);
  });
});
