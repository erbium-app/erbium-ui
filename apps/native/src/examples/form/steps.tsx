import {
  createMultiStepFormFinish,
  Form,
  MultiStepFormStep,
  useAppForm,
} from "@erbium/ui-native/components/form";
import {
  Stepper,
  StepperActions,
  StepperDots,
  StepperNext,
  StepperPanel,
  StepperPrevious,
} from "@erbium/ui-native/components/stepper";
import * as React from "react";

const steps = [{ id: "account" }, { id: "team" }];

const Example = () => {
  const form = useAppForm({
    defaultValues: { account: { name: "" }, team: { size: "small" } },
  });

  const finish = React.useMemo(() => createMultiStepFormFinish(form), [form]);

  return (
    <Form form={form}>
      <Stepper onFinish={finish} steps={steps}>
        <StepperDots />
        <StepperPanel value="account">
          <form.FormGroup
            name="account"
            validators={{
              onDynamic: ({ value }) =>
                value.name.trim() === ""
                  ? { fields: { name: "Enter your name." } }
                  : undefined,
            }}
          >
            {(group) => (
              <MultiStepFormStep group={group}>
                <form.AppField name="account.name">
                  {(field) => <field.TextField label="Name" required />}
                </form.AppField>
              </MultiStepFormStep>
            )}
          </form.FormGroup>
        </StepperPanel>
        <StepperPanel value="team">
          <form.FormGroup name="team">
            {(group) => (
              <MultiStepFormStep group={group}>
                <form.AppField name="team.size">
                  {(field) => (
                    <field.SegmentedField
                      label="Team size"
                      options={[
                        { label: "1–10", value: "small" },
                        { label: "11–50", value: "medium" },
                        { label: "Over 50", value: "large" },
                      ]}
                    />
                  )}
                </form.AppField>
              </MultiStepFormStep>
            )}
          </form.FormGroup>
        </StepperPanel>
        <StepperActions>
          <StepperPrevious />
          <StepperNext />
        </StepperActions>
      </Stepper>
    </Form>
  );
};

export default Example;
