import { describe, expect, it, jest } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderApp, wait } from "#test/render";

import type { ButtonProps } from "./button";
import {
  createMultiStepFormFinish,
  Form,
  MultiStepFormStep,
  useAppForm,
} from "./form";
import {
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireForm,
  QuestionnaireInput,
  QuestionnaireNext,
  useQuestionnaireForm,
} from "./questionnaire";
import { Stepper, StepperNext, StepperPanel } from "./stepper";

const required = {
  onDynamic: ({ value }: { value: string }) =>
    value === "" ? "Enter a name." : undefined,
};

const button = (name: string) => screen.getByRole("button", { name });

const press = async (name: string) => {
  await fireEvent.press(button(name));
  await wait(0);
};

interface SignUpProps {
  onSubmit: () => Promise<void>;
  onActionError?: ButtonProps["onActionError"];
}

const SignUp = ({ onActionError, onSubmit }: SignUpProps) => {
  const form = useAppForm({ defaultValues: { name: "" }, onSubmit });

  return (
    <Form form={form}>
      <form.AppField name="name" validators={required}>
        {(field) => <field.TextField label="Name" required />}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton onActionError={onActionError} successLabel="Saved">
          Save
        </form.SubmitButton>
      </form.AppForm>
    </Form>
  );
};

describe("Form", () => {
  it("shows an error after a rejected submit, clears it, then submits once", async () => {
    const onSubmit = jest.fn(async () => {
      await Promise.resolve();
    });

    await renderApp(<SignUp onSubmit={onSubmit} />);

    expect(screen.queryByText("Enter a name.")).toBeNull();

    await press("Save");

    expect(screen.getByText("Enter a name.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText(/Name/u), "Ada");
    await wait(0);

    expect(screen.queryByText("Enter a name.")).toBeNull();

    await press("Save");

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Saved")).toBeTruthy();
  });

  it("reports a failed submit", async () => {
    const failure = new Error("Offline");
    const onActionError = jest.fn<NonNullable<ButtonProps["onActionError"]>>();
    await renderApp(
      <SignUp
        onActionError={onActionError}
        onSubmit={async () => {
          await Promise.reject(failure);
        }}
      />
    );
    await fireEvent.changeText(screen.getByLabelText(/Name/u), "Ada");
    await press("Save");

    expect(onActionError).toHaveBeenCalledWith(failure);
  });
});

const Steps = ({ onSubmit }: { onSubmit: () => void }) => {
  const form = useAppForm({
    defaultValues: { one: { name: "" }, two: { name: "" } },
    onSubmit,
  });

  return (
    <Stepper
      onFinish={createMultiStepFormFinish(form)}
      steps={[{ id: "one" }, { id: "two" }]}
    >
      <StepperPanel value="one">
        <form.FormGroup name="one">
          {(group) => (
            <MultiStepFormStep group={group}>
              <form.AppField name="one.name" validators={required}>
                {(field) => <field.TextField label="First" />}
              </form.AppField>
            </MultiStepFormStep>
          )}
        </form.FormGroup>
      </StepperPanel>
      <StepperPanel value="two">Second step</StepperPanel>
      <StepperNext />
    </Stepper>
  );
};

describe("MultiStepFormStep", () => {
  it("moves on only from a valid step, then submits the form", async () => {
    const onSubmit = jest.fn<() => void>();
    await renderApp(<Steps onSubmit={onSubmit} />);
    await press("Next");

    expect(screen.getByText("Enter a name.")).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText("First"), "Ada");
    await press("Next");

    expect(screen.getByText("Second step")).toBeTruthy();

    await press("Finish");

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

interface SurveyProps {
  onSubmit: (value: { plan: string; tools: string[] }) => void;
}

const surveyItems = [
  { name: "plan", required: true },
  { name: "tools", required: true },
];

const surveyValues: { plan: string; tools: string[] } = { plan: "", tools: [] };

const Survey = ({ onSubmit }: SurveyProps) => {
  const form = useQuestionnaireForm({
    defaultValues: surveyValues,
    onSubmit: ({ value }) => {
      onSubmit(value);
    },
  });

  return (
    <QuestionnaireForm form={form} items={surveyItems}>
      <form.AppField name="plan">
        {(field) => (
          <field.QuestionnaireItem>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="solo">Solo</QuestionnaireChoice>
              <QuestionnaireInput aria-label="Other" />
            </QuestionnaireChoices>
            <field.QuestionnaireError />
          </field.QuestionnaireItem>
        )}
      </form.AppField>
      <form.AppField
        name="tools"
        validators={{
          onDynamic: ({ value }) =>
            value.length < 2 ? "Choose two." : undefined,
        }}
      >
        {(field) => (
          <field.QuestionnaireItem>
            <QuestionnaireChoices>
              <QuestionnaireChoice value="a">A</QuestionnaireChoice>
              <QuestionnaireChoice value="b">B</QuestionnaireChoice>
            </QuestionnaireChoices>
            <field.QuestionnaireError />
          </field.QuestionnaireItem>
        )}
      </form.AppField>
      <QuestionnaireNext />
    </QuestionnaireForm>
  );
};

describe("QuestionnaireForm", () => {
  it("holds chosen and written answers in the form's fields", async () => {
    const onSubmit = jest.fn<SurveyProps["onSubmit"]>();
    await renderApp(<Survey onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByRole("radio", { name: "Solo" }));
    await fireEvent.changeText(screen.getByLabelText("Other"), "Mine");

    expect(screen.getByDisplayValue("Mine")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Solo" })).not.toBeChecked();

    await press("Next");
    await fireEvent.press(screen.getByRole("checkbox", { name: "A" }));
    await press("Submit");

    expect(screen.getByText("Choose two.")).toBeTruthy();

    await fireEvent.press(screen.getByRole("checkbox", { name: "B" }));
    await press("Submit");

    expect(onSubmit).toHaveBeenCalledWith({ plan: "Mine", tools: ["a", "b"] });
  });
});
