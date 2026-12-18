import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { EditorCodeBlock } from "#editor/editor-code-block";

const setup = (language: string | null) => {
  const setLanguage = vi.fn<(next: string | null) => void>();

  render(
    <EditorCodeBlock
      code="const a = 1"
      language={language}
      readOnly={false}
      setLanguage={setLanguage}
    >
      <pre>const a = 1</pre>
    </EditorCodeBlock>
  );

  return setLanguage;
};

describe("code block language picker", () => {
  it("names the trigger after the current language", () => {
    setup("ts");

    expect(
      screen.getByRole("combobox", { name: "Code language, TypeScript" })
    ).toBeTruthy();
  });

  it("filters the languages and sets the chosen one", async () => {
    const setLanguage = setup(null);
    fireEvent.click(
      screen.getByRole("combobox", { name: "Code language, Plain text" })
    );

    fireEvent.change(
      await screen.findByRole("searchbox", { name: "Search languages" }),
      { target: { value: "pyth" } }
    );
    fireEvent.click(await screen.findByRole("option", { name: "Python" }));

    expect(setLanguage).toHaveBeenCalledWith("py");
  });

  it("clears the language when plain text is chosen", async () => {
    const setLanguage = setup("ts");
    fireEvent.click(
      screen.getByRole("combobox", { name: "Code language, TypeScript" })
    );
    fireEvent.click(await screen.findByRole("option", { name: "Plain text" }));

    expect(setLanguage).toHaveBeenCalledWith(null);
  });
});
