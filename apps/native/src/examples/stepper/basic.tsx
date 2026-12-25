import {
  Stepper,
  StepperActions,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperText,
  StepperTitle,
  StepperTrigger,
} from "@erbium/ui-native/components/stepper";

const steps = [
  { body: "Pick the plan that fits your team.", id: "plan", title: "Plan" },
  {
    body: "Name the workspace and choose its region.",
    id: "workspace",
    title: "Workspace",
  },
  { body: "Invite the people you work with.", id: "invite", title: "Invite" },
];

const Example = () => (
  <Stepper steps={steps}>
    <StepperList aria-label="Setup">
      {steps.map(({ id, title }) => (
        <StepperItem key={id} value={id}>
          <StepperTrigger>
            <StepperIndicator />
            <StepperText>
              <StepperTitle>{title}</StepperTitle>
            </StepperText>
          </StepperTrigger>
        </StepperItem>
      ))}
    </StepperList>
    {steps.map(({ body, id }) => (
      <StepperPanel className="text-muted-foreground" key={id} value={id}>
        {body}
      </StepperPanel>
    ))}
    <StepperActions>
      <StepperPrevious />
      <StepperNext />
    </StepperActions>
  </Stepper>
);

export default Example;
