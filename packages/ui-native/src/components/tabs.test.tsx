import { describe, expect, it } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, styleOf } from "#test/render";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

describe("Tabs", () => {
  it("shows the open tab's panel and strengthens its label", async () => {
    await renderApp(
      <Tabs defaultValue="account">
        <TabsList aria-label="Settings">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Your account</TabsContent>
        <TabsContent value="billing">Your plan</TabsContent>
      </Tabs>
    );

    const quiet = styleOf(screen.getByText("Billing")).color;

    expect(styleOf(screen.getByText("Account")).color).not.toBe(quiet);
    expect(screen.queryByText("Your plan")).toBeNull();

    await fireEvent.press(screen.getByRole("tab", { name: "Billing" }));

    expect(screen.getByText("Your plan")).toBeTruthy();
    expect(screen.queryByText("Your account")).toBeNull();
    expect(styleOf(screen.getByText("Billing")).color).not.toBe(quiet);
    expect(
      screen.getByRole("tab", { name: "Billing" }).props.accessibilityState
    ).toMatchObject({ selected: true });
  });
});
