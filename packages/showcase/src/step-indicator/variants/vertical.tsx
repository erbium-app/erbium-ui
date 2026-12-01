import { StepIndicator } from "@erbium/ui/blocks/step-indicator";
import { useState } from "react";

export default function StepIndicatorVerticalExample() {
  const [step, setStep] = useState(0);

  return (
    <StepIndicator
      orientation="vertical"
      count={5}
      value={step}
      onValueChange={setStep}
    />
  );
}
