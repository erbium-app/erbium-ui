---
title: "Questionnaire"
description: "Questions, answers and the flow between them."
---

The primitive is a [Stepper](/docs/native/primitives/stepper) that keeps answers. An item renders while it is the current one, and its answer stays when it is not.

Use the styled [Questionnaire](/docs/native/components/questionnaire) for Erbium’s design.

## Anatomy

```tsx
import { Questionnaire } from "@erbium-ui/react-native/questionnaire";

<Questionnaire.Root items={[{ name: "plan", required: true }]}>
  <Questionnaire.Item name="plan">
    <Questionnaire.Title>Which plan fits you?</Questionnaire.Title>
    <Questionnaire.Description />
    <Questionnaire.Choices>
      <Questionnaire.Choice value="solo">
        <Questionnaire.ChoiceIndicator />
      </Questionnaire.Choice>
      <Questionnaire.Input aria-label="Another answer" />
    </Questionnaire.Choices>
    <Questionnaire.Error />
  </Questionnaire.Item>
  <Questionnaire.Previous />
  <Questionnaire.Skip />
  <Questionnaire.Next />
</Questionnaire.Root>;
```

An answer has `choices`, the chosen values, and `text`, the written one. In an item without `multiple`, each clears the other. Pass `answer` and `onAnswerChange` to an item when something else owns its answer.
