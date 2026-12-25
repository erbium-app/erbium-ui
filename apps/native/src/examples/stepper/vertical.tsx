import {
  Stepper,
  StepperContent,
  StepperDescription,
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
import { View } from "react-native";

const steps = [
  { description: "Connect the repository", id: "source", title: "Source" },
  { description: "Pick a build command", id: "build", title: "Build" },
  { description: "Choose where it runs", id: "deploy", title: "Deploy" },
];

const Example = () => (
  <Stepper orientation="vertical" steps={steps}>
    <StepperList aria-label="New project">
      {steps.map(({ description, id, title }) => (
        <StepperItem key={id} value={id}>
          <StepperTrigger>
            <StepperIndicator />
            <StepperText>
              <StepperTitle>{title}</StepperTitle>
              <StepperDescription>{description}</StepperDescription>
            </StepperText>
          </StepperTrigger>
          <StepperContent>
            <StepperPanel className="pt-2" value={id}>
              <View className="flex-row gap-related">
                <StepperPrevious className="me-0" />
                <StepperNext finishLabel="Deploy" />
              </View>
            </StepperPanel>
          </StepperContent>
        </StepperItem>
      ))}
    </StepperList>
  </Stepper>
);

export default Example;
