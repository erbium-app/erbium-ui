import { useStepperFormGroup } from "@erbium-ui/react/stepper";
import type {
  StepperFormGroup,
  StepperFormGroupOptions,
} from "@erbium-ui/react/stepper";
import * as React from "react";

import { cn } from "../lib/utils";
import { FormGroupSubmitContext } from "./form";

type StepperFormProps = Omit<
  React.ComponentProps<"form">,
  "noValidate" | "onSubmit" | "ref"
> &
  StepperFormGroupOptions & {
    /** The step's `form.FormGroup`, named after the step. */
    group: StepperFormGroup;
  };

/**
 * A step's form, bound to its TanStack `FormGroup`. Next and Enter submit the group, the step
 * passes when the group is valid, and its fields shake on a rejected Next as on a rejected submit.
 */
const StepperForm = ({
  group,
  step,
  isEmpty,
  invalidateOnEdit,
  focusInvalid,
  className,
  ...props
}: StepperFormProps) => {
  const { attempts, formProps, submitting } = useStepperFormGroup(group, {
    focusInvalid,
    invalidateOnEdit,
    isEmpty,
    step,
  });

  const submit = React.useMemo(
    () => ({ attempts, submitting }),
    [attempts, submitting]
  );

  return (
    <FormGroupSubmitContext value={submit}>
      {/* oxlint-disable-next-line erbium-controls/use-component -- a step submits its TanStack FormGroup, not the whole form, so it cannot use Form */}
      <form
        data-slot="stepper-form"
        className={cn("flex flex-col gap-group", className)}
        {...formProps}
        {...props}
      />
    </FormGroupSubmitContext>
  );
};

export { StepperForm };

export { createStepperFormFinish } from "@erbium-ui/react/stepper";

export type { StepperFormProps };
