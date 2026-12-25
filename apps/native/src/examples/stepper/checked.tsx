import { Button } from "@erbium/ui-native/components/button";
import {
  Stepper,
  StepperActions,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperSkip,
  StepperText,
  StepperTitle,
  StepperTrigger,
} from "@erbium/ui-native/components/stepper";
import * as React from "react";

const steps = [
  { id: "address", title: "Address" },
  { id: "note", optional: true, title: "Note" },
  { id: "payment", title: "Payment" },
];

/** Answers after a moment, as a server would. */
const lookUp = async (isKnown: boolean) =>
  // oxlint-disable-next-line promise/avoid-new -- it wraps a timer.
  await new Promise<boolean>((resolve) => {
    setTimeout(() => {
      resolve(isKnown);
    }, 800);
  });

const Example = () => {
  const [hasAddress, setHasAddress] = React.useState(false);

  return (
    <Stepper
      guard={async ({ step }) => await lookUp(step !== "address" || hasAddress)}
      steps={steps}
    >
      <StepperList aria-label="Order">
        {steps.map(({ id, title }) => (
          <StepperItem key={id} value={id}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperText>
                <StepperTitle>{title}</StepperTitle>
              </StepperText>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
      <StepperPanel value="address">
        <Button
          onPress={() => {
            setHasAddress(true);
          }}
          variant="outline"
        >
          {hasAddress ? "12 Mill Lane" : "Use my address"}
        </Button>
      </StepperPanel>
      <StepperActions>
        <StepperPrevious />
        <StepperSkip />
        <StepperNext finishLabel="Pay" />
      </StepperActions>
    </Stepper>
  );
};

export default Example;
