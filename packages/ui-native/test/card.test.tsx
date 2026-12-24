import { describe, expect, it } from "@jest/globals";
import { screen } from "@testing-library/react-native";

import { Card, CardHeader, CardMedia, CardTitle } from "#components/card";
import { renderApp, styleOf } from "#test/render";

const header = (
  <CardHeader>
    <CardTitle>Lisbon</CardTitle>
  </CardHeader>
);

const media = <CardMedia testID="media" />;

/** The edges of the media that carry a hairline. */
const hairlines = () =>
  screen
    .getByTestId("media")
    .queryAll((element) => styleOf(element).height === 0.5)
    .map((line) => (styleOf(line).top === 0 ? "top" : "bottom"));

describe("CardMedia", () => {
  it.each([
    { card: [media, header], edges: ["bottom"], place: "first" },
    { card: [header, media], edges: ["top"], place: "last" },
    {
      card: [header, media, header],
      edges: ["top", "bottom"],
      place: "middle",
    },
    { card: [media], edges: [], place: "only" },
  ])(
    "draws a hairline only where it meets a section: $place",
    async ({ card, edges }) => {
      const [first, second, third] = card;

      await renderApp(
        <Card>
          {first}
          {second}
          {third}
        </Card>
      );

      expect(hairlines()).toEqual(edges);
    }
  );
});
