---
title: "Stepper"
description: "Steps, checks and navigation for a flow."
---

The primitive holds the flow: where the user is, what is done, and which step can be reached. It tells screen readers about each new step.

Use the styled [Stepper](/docs/native/components/stepper) for Erbium’s design.

## Anatomy

```tsx
import { Stepper } from "@erbium-ui/react-native/stepper";

<Stepper.Root steps={[{ id: "plan" }, { id: "invite", optional: true }]}>
  <Stepper.List aria-label="Setup">
    <Stepper.Item value="plan">
      <Stepper.Trigger>
        <Stepper.Indicator />
        <Stepper.Title>Plan</Stepper.Title>
        <Stepper.Description />
      </Stepper.Trigger>
      <Stepper.Separator />
    </Stepper.Item>
  </Stepper.List>
  <Stepper.Panel value="plan" />
  <Stepper.Previous />
  <Stepper.Skip />
  <Stepper.Next />
</Stepper.Root>;
```

## Navigation

With `navigation="linear"`, the default, a step opens once the required ones before it are done. With `free`, any step opens, and moving forward still checks the current one.

`guard` on the root checks every step. `useStepperGuard(id, guard)` inside a panel checks that step instead. `useStepper` returns the actions, such as `goTo`, `reset` and `snapshot`; pass a saved snapshot as `defaultSnapshot` to resume.

## Forms

`useStepperFormGroup(group)` binds a step to a TanStack `FormGroup`, and `createStepperFormFinish(form)` submits the whole form from the last step. The styled [Form](/docs/native/components/form) wraps both.
