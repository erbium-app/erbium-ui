import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp } from "#test/render";

import { PaginationControls } from "./pagination";

describe("PaginationControls", () => {
  it("goes to a page and marks it", async () => {
    const onPageChange = jest.fn<(page: number) => void>();
    await renderApp(
      <PaginationControls
        defaultPage={4}
        labels={{ next: "Weiter" }}
        onPageChange={onPageChange}
        pageCount={12}
      />
    );
    await fireEvent.press(screen.getByRole("button", { name: "Page 5" }));
    await fireEvent.press(screen.getByRole("button", { name: "Weiter" }));

    expect(onPageChange.mock.calls.map(([page]) => page)).toEqual([5, 6]);
    expect(screen.getByRole("button", { name: "Page 6" })).toBeSelected();
  });
});
