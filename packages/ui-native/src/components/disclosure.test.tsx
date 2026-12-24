import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf, wait } from "#test/render";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion";
import { Button } from "./button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible";

describe("Accordion", () => {
  it("opens one panel at a time and says which", async () => {
    await renderApp(
      <Accordion defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Two days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Returns</AccordionTrigger>
          <AccordionContent>Thirty days.</AccordionContent>
        </AccordionItem>
      </Accordion>
    );

    expect(screen.getByText("Two days.")).toBeTruthy();
    expect(screen.queryByText("Thirty days.")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Returns" }));
    await wait(300);

    expect(screen.queryByText("Two days.")).toBeNull();
    expect(screen.getByText("Thirty days.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Returns" })).toBeExpanded();
    expect(screen.getByRole("button", { name: "Shipping" })).toBeCollapsed();
  });
});

describe("Collapsible", () => {
  it("opens from a button of the app's own", async () => {
    const onOpenChange = jest.fn<(...args: unknown[]) => void>();

    await renderApp(
      <Collapsible onOpenChange={onOpenChange}>
        <CollapsibleTrigger render={<Button variant="outline">More</Button>} />
        <CollapsibleContent>Details</CollapsibleContent>
      </Collapsible>
    );

    const trigger = screen.getByRole("button", { name: "More" });

    expect(styleOf(trigger).boxShadow).toBeDefined();

    await fireEvent.press(trigger);

    expect(onOpenChange.mock.calls[0]?.[0]).toBe(true);
    expect(screen.getByText("Details")).toBeTruthy();
  });
});
