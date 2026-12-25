import { describe, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { Stepper } from "./index";
import type { StepperGuard, StepperRootProps } from "./index";

const steps = [
  { id: "account" },
  { id: "photo", optional: true },
  { id: "address" },
  { id: "done" },
];

const example = (props: Partial<StepperRootProps> = {}) => (
  <Stepper.Root steps={steps} {...props}>
    <Stepper.List aria-label="Sign up">
      {steps.map(({ id }) => (
        <Stepper.Item key={id} value={id}>
          <Stepper.Trigger>
            <Stepper.Title>{id}</Stepper.Title>
          </Stepper.Trigger>
        </Stepper.Item>
      ))}
    </Stepper.List>
    {steps.map(({ id }) => (
      <Stepper.Panel key={id} value={id}>
        <Text>{`Panel ${id}`}</Text>
      </Stepper.Panel>
    ))}
    <Stepper.Previous aria-label="Back" />
    <Stepper.Skip aria-label="Skip" />
    <Stepper.Next aria-label="Next" />
  </Stepper.Root>
);

const button = (name: string) => screen.getByRole("button", { name });

describe("Stepper", () => {
  it("moves on, skips, returns and finishes", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const onFinish = jest.fn<() => void>();
    await render(example({ onFinish }));

    expect(button("Back")).toBeDisabled();
    expect(button("done")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();

    await fireEvent.press(button("Next"));

    expect(announce).toHaveBeenLastCalledWith("Step 2 of 4");
    expect(screen.getByText("Panel photo")).toBeTruthy();
    expect(button("account").props.accessibilityValue).toEqual({
      text: "completed",
    });

    await fireEvent.press(button("Skip"));
    await fireEvent.press(button("account"));

    expect(screen.getByText("Panel account")).toBeTruthy();

    for (let press = 0; press < 4; press += 1) {
      // oxlint-disable-next-line no-await-in-loop -- each press waits for the step before it.
      await fireEvent.press(button("Next"));
    }

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("waits for a guard, and stays on a step that fails it", async () => {
    const answers: ((valid: boolean) => void)[] = [];

    const guard = jest.fn<StepperGuard>(
      async () =>
        // oxlint-disable-next-line promise/avoid-new -- the test answers the guard by hand.
        await new Promise<boolean>((resolve) => {
          answers.push(resolve);
        })
    );

    await render(example({ guard }));
    await fireEvent.press(button("Next"));

    expect(button("Next")).toBeBusy();

    await act(async () => {
      answers[0]?.(false);
      await Promise.resolve();
    });

    expect(button("Next")).not.toBeBusy();
    expect(screen.getByText("Panel account")).toBeTruthy();
    expect(button("account").props.accessibilityValue).toEqual({
      text: "has errors",
    });
  });

  it("refuses a step the flow cannot reach", async () => {
    const onValueChange =
      jest.fn<NonNullable<StepperRootProps["onValueChange"]>>();

    await render(example({ onValueChange, value: "account" }));
    await screen.rerender(example({ onValueChange, value: "done" }));

    expect(onValueChange).toHaveBeenCalledWith("account", {
      from: "done",
      reason: "unreachable",
    });
  });
});
