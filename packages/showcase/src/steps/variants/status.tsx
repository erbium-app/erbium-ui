import {
  Steps,
  StepsContent,
  StepsDescription,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui/components/steps";

const steps = [
  { detail: "June 2", status: "complete", title: "Ordered" },
  { detail: "Arrives June 5", status: "current", title: "Shipped" },
  { detail: "Leave at the door", status: "upcoming", title: "Delivered" },
] as const;

export default function StepsStatusExample() {
  return (
    <Steps aria-label="Order" className="max-w-xs">
      {steps.map((step) => (
        <StepsItem key={step.title} status={step.status}>
          <StepsMarker />
          <StepsContent>
            <StepsTitle>{step.title}</StepsTitle>
            <StepsDescription>{step.detail}</StepsDescription>
          </StepsContent>
        </StepsItem>
      ))}
    </Steps>
  );
}
