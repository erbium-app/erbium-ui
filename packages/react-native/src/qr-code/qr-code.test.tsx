import { describe, expect, it } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { QRCode, useQRCode } from "./index";

const Drawing = () => {
  const { eyeCenters, eyeFrames, modules, size } = useQRCode();

  return (
    <Text testID="drawing">
      {[size, ...[eyeCenters, eyeFrames, modules].map((path) => path[0])].join(
        ","
      )}
    </Text>
  );
};

describe("QRCode", () => {
  it("encodes its value as paths", async () => {
    await render(
      <QRCode.Root value="https://erbium.app">
        <QRCode.Image aria-label="Open Erbium" />
        <QRCode.Logo testID="logo" />
        <Drawing />
      </QRCode.Root>
    );

    expect(screen.getByRole("img", { name: "Open Erbium" })).toBeTruthy();
    expect(screen.getByTestId("drawing")).toHaveTextContent("33,M,M,M");
    expect(
      screen.queryByTestId("logo", { includeHiddenElements: true })
    ).toBeNull();
  });

  it("puts a logo over the space it keeps clear", async () => {
    await render(
      <QRCode.Root logoSize={0.25} margin={0} value="erbium">
        <QRCode.Logo testID="logo" />
      </QRCode.Root>
    );

    const { left, width } = screen.getByTestId("logo", {
      includeHiddenElements: true,
    }).props.style;

    expect([left, width]).toEqual([
      "38.095238095238095%",
      "23.809523809523807%",
    ]);
  });
});
