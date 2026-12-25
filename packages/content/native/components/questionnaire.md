---
title: "Questionnaire"
description: "Questions answered one at a time."
---

Give `Questionnaire` its `items` and render one `QuestionnaireItem` for each. An item takes one answer, or several with `multiple`. A `QuestionnaireInput` takes one in the user's own words. Name it with `aria-label`: a placeholder is not a name.

A `required` item cannot be skipped. Next refuses to leave a question without an answer, shows the error and shakes the answers. `QuestionnaireNext` submits on the last question:

```tsx
<Questionnaire
  items={[{ name: "plan", required: true }, { name: "tools" }]}
  onSubmit={async (answers) => {
    await save(answers.plan.choices, answers.tools.text);
  }}
/>
```

`answers` and `onAnswersChange` control the answers, and `defaultItem` resumes at a question. A `disabled` item leaves the flow, so a question can depend on an earlier answer.

For answers that live in a [Form](/docs/native/components/form), use `useQuestionnaireForm` and `QuestionnaireForm`, with `field.QuestionnaireItem` and `field.QuestionnaireError`. A string field holds one answer, and an array of strings several.
