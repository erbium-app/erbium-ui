import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui/components/steps";

const steps = [
  { status: "complete", title: "Ordered" },
  { status: "current", title: "Shipped" },
  { status: "upcoming", title: "Delivered" },
] as const;

export default function StepsHorizontalExample() {
  return (
    <Steps aria-label="Order" orientation="horizontal" className="max-w-lg">
      {steps.map((step) => (
        <StepsItem key={step.title} status={step.status}>
          <StepsMarker />
          <StepsContent>
            <StepsTitle>{step.title}</StepsTitle>
          </StepsContent>
        </StepsItem>
      ))}
    </Steps>
  );
}
