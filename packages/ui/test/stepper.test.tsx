import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vite-plus/test";

import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperSkip,
  StepperText,
  StepperTitle,
  StepperTrigger,
} from "../src/components/stepper";

const steps = [{ id: "plan" }, { id: "extras", optional: true }, { id: "pay" }];

/** Each step as drawn: its mark's status, its symbol, and whether its line is filled. */
const drawn = () =>
  screen.getAllByRole("listitem").map((item) => {
    const marker = item.querySelector<HTMLElement>(
      "[data-slot=stepper-indicator]"
    );

    const line = item.querySelector<HTMLElement>("[data-slot=steps-line]");
    const symbol = marker?.querySelector("svg") ? "icon" : marker?.textContent;

    return [marker?.dataset.status, symbol, line?.dataset.filled === ""];
  });

describe(Stepper, () => {
  it("fills the line after a resolved step and keeps its symbol when the user goes back", async () => {
    const user = userEvent.setup();

    render(
      <Stepper steps={steps}>
        <StepperList aria-label="Checkout">
          {steps.map((step) => (
            <StepperItem key={step.id} value={step.id}>
              <StepperTrigger>
                <StepperIndicator />
                <StepperText>
                  <StepperTitle>{step.id}</StepperTitle>
                </StepperText>
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
        <StepperSkip />
        <StepperNext />
      </Stepper>
    );

    expect(drawn()).toStrictEqual([
      ["current", "1", false],
      ["upcoming", "2", false],
      ["upcoming", "3", false],
    ]);

    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Skip" }));
    await user.click(screen.getByRole("button", { name: /^plan/u }));

    expect(drawn()).toStrictEqual([
      ["current", "icon", true],
      ["skipped", "icon", true],
      ["upcoming", "3", false],
    ]);
  });
});
