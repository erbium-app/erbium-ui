import {
  Steps,
  StepsContent,
  StepsDescription,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui-native/components/steps";

const Example = () => (
  <Steps>
    <StepsItem status="complete">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Order placed</StepsTitle>
      </StepsContent>
    </StepsItem>
    <StepsItem status="current">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>On its way</StepsTitle>
        <StepsDescription>Arrives on Thursday.</StepsDescription>
      </StepsContent>
    </StepsItem>
    <StepsItem status="upcoming">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Delivered</StepsTitle>
      </StepsContent>
    </StepsItem>
  </Steps>
);

export default Example;
