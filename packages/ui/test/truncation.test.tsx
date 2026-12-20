import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { CodeBlockFileName } from "#blocks/code-block";

describe(CodeBlockFileName, () => {
  it("cuts a name in the middle and keeps the whole of it", () => {
    const { container } = render(
      <CodeBlockFileName>quarterly-report-final.tsx</CodeBlockFileName>
    );

    expect(container.firstElementChild?.childElementCount).toBe(2);
    expect(container.textContent).toBe("quarterly-report-final.tsx");
  });
});
