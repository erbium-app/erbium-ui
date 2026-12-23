import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer } from "#blocks/composer";

const trigger = () => screen.getByRole("button", { name: "Add to prompt" });

describe("composer tools", () => {
  it("omits the menu for a text-only draft", () => {
    render(
      <Composer.Root scopeKey="text" label="Prompt" onSubmit={() => {}}>
        <Composer.Input />
        <Composer.Toolbar />
      </Composer.Root>
    );

    expect(screen.queryByRole("button", { name: "Add to prompt" })).toBeNull();
  });

  it("opens the file picker from the menu and the draft shortcut", async () => {
    const user = userEvent.setup();

    const picker = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => {});

    render(
      <Composer.Root
        scopeKey="files"
        label="Prompt"
        attachments={{
          upload: vi.fn<() => Promise<string>>().mockResolvedValue("file"),
        }}
        onSubmit={() => {}}
      >
        <Composer.Input />
        <Composer.Toolbar />
      </Composer.Root>
    );

    const input = await screen.findByRole("textbox");
    await user.click(trigger());
    await user.click(
      await screen.findByRole("menuitem", { name: /Images and files/u })
    );

    expect(picker).toHaveBeenCalledOnce();

    fireEvent.keyDown(input, { key: "u", code: "KeyU", ctrlKey: true });

    expect(picker).toHaveBeenCalledTimes(2);

    picker.mockRestore();
  });

  it.each([
    ["Commands", "/", "Review"],
    ["Context", "@", "Notes"],
  ])(
    "returns focus to the draft and opens %s at the caret",
    async (label, char, item) => {
      const user = userEvent.setup();
      render(
        <Composer.Root
          scopeKey="tools"
          label="Prompt"
          onSubmit={() => {}}
          plugins={[
            {
              id: "tools",
              label: "Workspace",
              commands: {
                items: [
                  { id: "review", label: "Review", text: "Review changes" },
                ],
              },
              mentions: {
                items: [{ id: "notes", label: "Notes", text: "Notes" }],
              },
            },
          ]}
        >
          <Composer.Input />
          <Composer.Toolbar />
        </Composer.Root>
      );

      const input = await screen.findByRole("textbox");
      fireEvent.paste(input, {
        clipboardData: {
          files: [],
          types: ["text/plain"],
          getData: (type: string) => (type === "text/plain" ? "Use" : ""),
        },
      });
      await user.click(trigger());
      await user.click(
        await screen.findByRole("menuitem", { name: new RegExp(label, "u") })
      );

      await waitFor(() => {
        expect(document.activeElement).toBe(input);
      });

      expect(input.textContent).toBe(`Use ${char}`);
      await expect(screen.findByText(item)).resolves.toBeTruthy();

      await user.keyboard("{Escape}");
      await user.click(trigger());
      await user.click(
        await screen.findByRole("menuitem", { name: new RegExp(label, "u") })
      );

      await expect(screen.findByText(item)).resolves.toBeTruthy();
      expect(input.textContent).toBe(`Use ${char}`);
    }
  );
});
