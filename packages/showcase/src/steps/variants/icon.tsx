import { Icon } from "@erbium/ui/components/icon";
import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui/components/steps";

const steps = [
  { icon: "folder-plus", title: "Create a project" },
  { icon: "git-branch", title: "Connect the repository" },
  { icon: "globe", title: "Add a domain" },
] as const;

export default function StepsIconExample() {
  return (
    <Steps className="max-w-xs">
      {steps.map((step) => (
        <StepsItem key={step.title}>
          <StepsMarker>
            <Icon name={step.icon} />
          </StepsMarker>
          <StepsContent>
            <StepsTitle>{step.title}</StepsTitle>
          </StepsContent>
        </StepsItem>
      ))}
    </Steps>
  );
}
