import {
  Stepper,
  StepperActions,
  StepperDots,
  StepperNext,
  StepperPanel,
  StepperPrevious,
} from "@erbium/ui-native/components/stepper";

const steps = [
  { body: "Projects hold your files.", id: "projects" },
  { body: "Search finds any file or person.", id: "search" },
  { body: "Share a link to bring anyone in.", id: "sharing" },
];

const Example = () => (
  <Stepper steps={steps}>
    <StepperDots aria-label="Tour" />
    {steps.map(({ body, id }) => (
      <StepperPanel className="items-center text-control" key={id} value={id}>
        {body}
      </StepperPanel>
    ))}
    <StepperActions>
      <StepperPrevious />
      <StepperNext finishLabel="Start" />
    </StepperActions>
  </Stepper>
);

export default Example;
