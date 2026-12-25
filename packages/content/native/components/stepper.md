---
title: "Stepper"
description: "A flow of steps that checks each one before the next."
---

Give `Stepper` its `steps`, and render one `StepperItem` and one `StepperPanel` for each. A horizontal stepper shows the title of the current step only, so it fits a phone; screen readers hear all of them. `StepperDots` is the same flow as a row of dots.

`guard` checks the current step before the user moves on, and may return a promise: `StepperNext` shows a spinner meanwhile. `onFinish` runs on the last step. Return `issues` by step from it to send the user back to the first one that failed.

Steps can be `optional`, `disabled` or a `review` of the others. For all of it, see the [primitive](/docs/native/primitives/stepper). To only show a sequence, use [Steps](/docs/native/components/steps).
