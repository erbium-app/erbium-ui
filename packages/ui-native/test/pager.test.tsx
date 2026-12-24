// @ts-nocheck -- it reads the app's pager from disk, whose types belong to another package.
import path from "node:path";

import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";
import * as React from "react";
import { Text } from "react-native";
import FlatList from "react-native/Libraries/Lists/FlatList";

import { renderApp, wait } from "#test/render";

const { Pager } = jest.requireActual(
  path.resolve(__dirname, "../../../apps/native/src/components/pager.tsx")
);

const pageOf = (title: string) => ({
  Component: () => <Text>{`${title} content`}</Text>,
  id: title,
  title,
});

const contentsButton = { name: "Table of contents" };

describe("Pager", () => {
  it("goes to the page chosen in the table of contents", async () => {
    const scrollToIndex = jest
      .spyOn(FlatList.prototype, "scrollToIndex")
      .mockImplementation(() => {});

    await renderApp(
      <Pager
        bottomInset={0}
        pages={["Sizes", "Variants", "Icons"].map(pageOf)}
        topInset={0}
      />
    );

    await fireEvent.press(screen.getByRole("button", contentsButton));
    expect(screen.getByRole("button", { name: "Sizes" })).toBeTruthy();

    await fireEvent.press(screen.getByRole("button", { name: "Icons" }));
    expect(scrollToIndex).toHaveBeenCalledWith({ animated: false, index: 2 });

    await wait(500);
    expect(screen.queryByRole("button", { name: "Icons" })).toBeNull();
  });

  it("offers no table of contents for one page", async () => {
    await renderApp(
      <Pager bottomInset={0} pages={[pageOf("Basic")]} topInset={0} />
    );

    expect(screen.getByText("Basic content")).toBeTruthy();
    expect(screen.queryByRole("button", contentsButton)).toBeNull();
  });
});
