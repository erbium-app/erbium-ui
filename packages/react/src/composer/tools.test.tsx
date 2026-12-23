import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Composer, useComposerTools } from "./index";

const Tools = () => {
  const { attach, commands, context, disabled } = useComposerTools();

  return (
    <>
      <Composer.Input />
      {attach && (
        <button type="button" disabled={disabled} onClick={attach}>
          File
        </button>
      )}
      {commands && (
        <button type="button" disabled={disabled} onClick={commands}>
          Command
        </button>
      )}
      {context && (
        <button type="button" disabled={disabled} onClick={context}>
          Context
        </button>
      )}
    </>
  );
};

describe(useComposerTools, () => {
  it("only exposes configured sources and separates a trigger from existing text", async () => {
    render(
      <Composer.Root
        scopeKey="commands"
        label="Prompt"
        onSubmit={vi.fn<() => void>()}
        plugins={[
          {
            id: "review",
            label: "Review",
            commands: {
              items: [{ id: "review", label: "Review", text: "Review" }],
            },
          },
        ]}
      >
        <Tools />
      </Composer.Root>
    );

    const input = await screen.findByRole("textbox");
    fireEvent.paste(input, {
      clipboardData: {
        files: [],
        types: ["text/plain"],
        getData: (type: string) => (type === "text/plain" ? "Check" : ""),
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Command" }));

    expect(input.textContent).toBe("Check /");
    expect(screen.queryByText("File")).toBeNull();
    expect(screen.queryByText("Context")).toBeNull();
  });

  it("keeps context tools disabled for a read-only draft", async () => {
    render(
      <Composer.Root
        scopeKey="references"
        label="Prompt"
        readOnly
        onSubmit={vi.fn<() => void>()}
        context={[{ scope: "docs", id: "notes", kind: "file", label: "Notes" }]}
      >
        <Tools />
      </Composer.Root>
    );

    await screen.findByRole("textbox");

    expect(screen.getByText("Context").hasAttribute("disabled")).toBeTruthy();
  });
});
