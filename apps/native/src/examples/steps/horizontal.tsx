import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui-native/components/steps";

const Example = () => (
  <Steps orientation="horizontal">
    <StepsItem status="complete">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Cart</StepsTitle>
      </StepsContent>
    </StepsItem>
    <StepsItem status="current">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Pay</StepsTitle>
      </StepsContent>
    </StepsItem>
    <StepsItem status="upcoming">
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Done</StepsTitle>
      </StepsContent>
    </StepsItem>
  </Steps>
);

export default Example;
