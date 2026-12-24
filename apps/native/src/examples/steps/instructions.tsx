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
    <StepsItem>
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Open the lid</StepsTitle>
        <StepsDescription>Press the latch at the front.</StepsDescription>
      </StepsContent>
    </StepsItem>
    <StepsItem>
      <StepsMarker />
      <StepsContent>
        <StepsTitle>Add water</StepsTitle>
        <StepsDescription>Stop at the line.</StepsDescription>
      </StepsContent>
    </StepsItem>
  </Steps>
);

export default Example;
