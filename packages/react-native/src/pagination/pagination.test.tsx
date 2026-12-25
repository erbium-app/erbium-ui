import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { Pagination } from "./index";
import type { PaginationRootProps } from "./index";

const example = (props: Partial<PaginationRootProps> = {}) => (
  <Pagination.Root pageCount={9} {...props}>
    <Pagination.Previous />
    <Pagination.Items>
      {(item) =>
        item.type === "page" ? (
          <Pagination.Page page={item.page} />
        ) : (
          <Text>…</Text>
        )
      }
    </Pagination.Items>
    <Pagination.Next />
    <Pagination.Last />
    <Pagination.Status testID="status" />
  </Pagination.Root>
);

const button = (name: string) => screen.getByRole("button", { name });

describe("Pagination", () => {
  it("steps, jumps, and stops at both ends", async () => {
    await render(example());

    expect(button("Previous page")).toBeDisabled();
    expect(button("Page 1")).toBeSelected();

    await fireEvent.press(button("Next page"));

    expect(button("Page 2")).toBeSelected();
    expect(button("Previous page")).toBeEnabled();

    await fireEvent.press(button("Last page"));

    expect(screen.getByTestId("status")).toHaveTextContent("9 of 9");
    expect(button("Next page")).toBeDisabled();
  });

  it("keeps the page when the change is canceled", async () => {
    const onPageChange = jest.fn<
      NonNullable<PaginationRootProps["onPageChange"]>
    >((_, details) => {
      details.cancel();
    });

    await render(example({ defaultPage: 5, onPageChange }));
    await fireEvent.press(button("Page 6"));

    expect(onPageChange).toHaveBeenCalledWith(
      6,
      expect.objectContaining({ reason: "page-press" })
    );
    expect(button("Page 5")).toBeSelected();
    expect(screen.getAllByText("…")).toHaveLength(2);
  });
});
