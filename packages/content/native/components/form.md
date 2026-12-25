---
title: "Form"
description: "Form state, validation and submission."
---

`useAppForm` is [TanStack Form](https://tanstack.com/form/latest) with this library's fields. Inside `form.AppField`, `field` has `TextField`, `PasswordField`, `TextareaField`, `CheckboxField`, `SwitchField`, `SegmentedField` and `OTPField`. For another control, compose `field.Field` and `field.FieldError`, and connect it to `field.state.value` and `field.handleChange`.

`Form` stacks the fields and gives the form to `form.SubmitButton`. The button shows loading, success and failure.

## Validation

Put validators in `onDynamic`: they run on submit, then on every change. Pass a function that returns a message, or any [Standard Schema](https://standardschema.dev), for one field or for the whole form. A field shows its errors only after it is touched, and a rejected submit shakes every invalid field.

`required` marks the label and tells screen readers. It does not validate.

## Multi-step forms

Put each step's fields in a `form.FormGroup` named after the step, with its validators, and wrap them in `MultiStepFormStep` inside a [Stepper](/docs/native/components/stepper):

```tsx
<Stepper onFinish={createMultiStepFormFinish(form)} steps={steps}>
  <StepperPanel value="account">
    <form.FormGroup name="account" validators={{ onDynamic: checkAccount }}>
      {(group) => (
        <MultiStepFormStep group={group}>
          <form.AppField name="account.name">
            {(field) => <field.TextField label="Name" required />}
          </form.AppField>
        </MultiStepFormStep>
      )}
    </form.FormGroup>
  </StepperPanel>
  <StepperNext />
</Stepper>
```

Next checks the step. The last one submits the form, and returns to the first step with an error.
