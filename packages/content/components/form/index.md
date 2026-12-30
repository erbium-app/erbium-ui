---
title: Form
description: "Manage form state, validation, and submission."
---

## Usage

Forms use [TanStack Form](https://tanstack.com/form/latest) for state and submission and [Effect Schema](https://effect.website/docs/schema/introduction/) for validation. `@erbium/ui/components/form` binds the two to Erbium's fields, so a form is a schema, a `useAppForm` call, and one `form.AppField` per value.

**Import:** `@erbium/ui/components/form`

```tsx
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Schema } from "effect";

const Signup = Schema.Struct({
  email: Schema.String.check(
    Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, {
      message: "Enter a valid email address.",
    })
  ),
  name: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter your name." })),
});

const SignupForm = () => {
  const form = useAppForm({
    defaultValues: { email: "", name: "" },
    validators: { onDynamic: Schema.toStandardSchemaV1(Signup) },
    onSubmit: async ({ value }) => {
      const signup = Schema.decodeUnknownSync(Signup)(value);
      await save(signup);
    },
  });

  return (
    <Form form={form}>
      <form.AppField name="name">
        {(field) => <field.TextField label="Name" required />}
      </form.AppField>
      <form.AppField name="email">
        {(field) => <field.TextField label="Email" type="email" required />}
      </form.AppField>
      <form.SubmitButton successLabel="Saved">Sign up</form.SubmitButton>
    </Form>
  );
};
```

## Validation

Write validation as an Effect Schema and pass it through `Schema.toStandardSchemaV1`. TanStack Form accepts any Standard Schema, so the same schema validates the whole form (`useAppForm({ validators })`) or one field (`form.AppField validators`). Messages come from the schema: a `message` on a check such as `Schema.isNonEmpty({ message })`, an `annotate({ message })` on a type, or the `issue` of a `Schema.makeFilter` that spans fields. Give the filter issue a `path` to place it on a field.

`useAppForm` defaults to `revalidateLogic()`, so put the schema in `validators.onDynamic`: nothing is checked until the first submit, then every change revalidates and fixing a value clears its error immediately. Pass your own `validationLogic` to change that. Field-level `onChange`, `onBlur`, and `onSubmit` validators keep their usual TanStack behavior.

TanStack Form passes the encoded values to `onSubmit`. Decode them with the same schema to get its output type, for example trimmed strings. On the server, decode the request with the same schema.

## Fields

Inside `form.AppField`, the `field` render argument carries Erbium's bound components:

| Component | Use |
| --- | --- |
| `field.TextField` | Label, `Input`, description, and error for a string. |
| `field.SlugField` | [Slug input](/docs/components/input#normalizing-edits) with a label, description, and error. |
| `field.PasswordField` | Label, `PasswordInput`, description, and error for a password string. |
| `field.TextareaField` | Label, `Textarea`, description, and error for a string. |
| `field.CheckboxField` | `Checkbox` with its label and description for a boolean. |
| `field.SwitchField` | `Switch` after its label and description for a boolean. |
| `field.SegmentedField` | Label, `SegmentedControl`, description, and error for one of a few string `options`. |
| `field.OTPField` | `OTPField` bound to a string. Validation drives its pending, error, and success states. |
| `field.Field` | `Field` with `name`, `invalid`, `touched`, and `dirty` bound, for your own composition. |
| `field.FieldError` | `FieldError` showing the field's messages. |

Pass `normalize` to `field.TextField` or `field.TextareaField` to format edits before they reach form state. Use `field.SlugField` for lowercase ASCII identifiers. Keep the final format check in your schema so a trailing hyphen can be typed but cannot be submitted.

Use `field.PasswordField` for passwords rather than `field.TextField` with `type="password"`: it adds the show and hide toggle, and pressing the toggle does not touch the field. See [Password Input](/docs/components/password-input).

A field shows its errors only after it is touched; typing, blurring, and submitting all touch it. Errors are decoded from strings or Standard Schema issues, so Effect Schema messages and plain validator strings render the same way. `FieldDescription` steps aside while an error shows.

Each rejected submit shakes every invalid field. `field.Field` owns the shake, so the bound fields and your own compositions behave the same: a Select, Radio Group, Segmented Control, Autocomplete, or OTP field inside `field.Field` shakes without extra wiring. The shake targets the field's control, meaning each direct child of `field.Field` other than its label, description, error, and hidden helpers. Keep the control a direct child of `field.Field` rather than wrapping it in another element with the label. A choice field, where a checkbox, radio, or switch sits beside its label, shakes as a whole row. Pass `shakeOn="control"` or `shakeOn="field"` to override the default `"auto"`.

A toggle that must be on, such as accepting terms, needs no error text: its label already says what is expected, and the invalid outline plus the shake say it is required. `CheckboxField` and `SwitchField` therefore shake the control together with its label and keep the message for assistive technology only. Pass `showError` to show it.

Set `required` on a bound text, password, textarea, checkbox, switch, or segmented field to mark the label and set the control's required state. Standard Schema validators describe how to validate a value. Declare required state in the field UI and enforce it in the validator.

For a custom composition, set `required` on `field.Field` to mark its label. `field.OTPField` and `FieldControl` inherit this setting. For other controls, use their `required` prop to convey the same state.

To show the state of a check while someone types, such as whether a username is free, compose an [Input Group](/docs/components/input-group#status) with `InputGroupStatus` inside `field.Field`.

Compose a custom field from `field.Field`, `field.FieldError`, and your own control:

```tsx
<form.AppField
  name="code"
  validators={{ onSubmit: Schema.toStandardSchemaV1(Code) }}
>
  {(field) => (
    <field.Field required>
      <FieldLabel>Verification code</FieldLabel>
      <field.OTPField length={6} groups={[3, 3]} />
      <field.FieldError />
    </field.Field>
  )}
</form.AppField>
```

## Form errors

`form.FormError` shows what is wrong with the form as a whole, such as a rejected password. Place it where the message should appear, usually above the submit button:

```tsx
const form = useAppForm({
  defaultValues: { email: "", password: "" },
  validators: {
    onSubmitAsync: async ({ value }) => {
      const { error } = await signIn(value);

      return error?.message;
    },
  },
});

<Form form={form}>
  …
  <form.FormError />
  <form.SubmitButton successLabel="Signed in">Sign in</form.SubmitButton>
</Form>;
```

It shows the string a form validator returns and the issues of a schema that have no `path`. A schema issue with a path shows on its field. To place a server's message on a field, return `{ fields: { username: "That name is taken." } }`.

Send the request in `onSubmitAsync` when the server can turn the values down: the button goes back to idle and the message shows. `onSubmit` then runs only after a pass, which makes it the place to navigate or close a dialog. The next edit clears the message.

Like `FieldError`, it is announced, and it opens and closes its own room, so it leaves no gap while there is nothing to show.

## Submission

`Form` renders the native `<form>` with `noValidate`, submits through `form.handleSubmit()`, and provides the form to `form.SubmitButton`. `form.SubmitButton` is a [Button](/docs/components/button) that shows loading while the form submits, success after a submit that passed validation, and an error when `onSubmit` throws or rejects. `Form` passes that failure to `reportError`; show its message yourself, in a toast or an alert. For a rejection the person can fix, use [form errors](#form-errors) instead.

## Multi-step forms

Split a form across the steps of a [Stepper](/docs/components/stepper). It stays one form with one schema. Put each step's fields in a `form.FormGroup` named after the step, and wrap them in `MultiStepFormStep`:

```tsx
<Stepper steps={steps} onFinish={createMultiStepFormFinish(form)}>
  …
  <StepperPanel value="account">
    <form.FormGroup
      name="account"
      validators={{ onDynamic: Schema.toStandardSchemaV1(Account) }}
    >
      {(group) => (
        <MultiStepFormStep group={group}>
          <form.AppField name="account.email">
            {(field) => <field.TextField label="Email" required />}
          </form.AppField>
        </MultiStepFormStep>
      )}
    </form.FormGroup>
  </StepperPanel>
  …
</Stepper>
```

Next and Enter check the current step, and a rejected step shakes its invalid fields. `createMultiStepFormFinish(form)` submits the whole form from the last step, and returns to the first step with errors. The [TanStack Form example](/docs/components/stepper#tanstack-form) shows a full sign-up with a server error.

## Custom components

Add your own bound components with `extendForm({ fieldComponents, formComponents })` and read the field inside them with `useFieldContext`. The questionnaire binding, `useQuestionnaireForm` and `QuestionnaireForm` in `@erbium/ui/components/questionnaire`, is built this way.

For application examples, use `useAppForm` for submitted values, validation, and submit status. Use bound fields where available. For controls such as Select and Date Picker, compose `field.Field` and `field.FieldError`, connect the control to `field.state.value` and `field.handleChange`, and call `field.handleBlur` when the control loses focus. Keep navigation in the router and view-only state, such as a dialog's open state, in the surrounding component.
