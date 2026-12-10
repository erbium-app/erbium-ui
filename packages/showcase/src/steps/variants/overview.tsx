import { CodeBlock } from "@erbium/ui/blocks/code-block";
import {
  Steps,
  StepsContent,
  StepsItem,
  StepsMarker,
  StepsTitle,
} from "@erbium/ui/components/steps";

export default function StepsExample() {
  return (
    <Steps className="max-w-lg">
      <StepsItem>
        <StepsMarker />
        <StepsContent>
          <StepsTitle>Install the package</StepsTitle>
          <CodeBlock
            className="mt-3"
            code="npm install @erbium-ui/react"
            language="shell"
            surface="command"
          />
        </StepsContent>
      </StepsItem>
      <StepsItem>
        <StepsMarker />
        <StepsContent>
          <StepsTitle>Import the parts</StepsTitle>
          <CodeBlock
            className="mt-3"
            code='import { Slider } from "@erbium-ui/react/slider";'
            language="tsx"
          />
        </StepsContent>
      </StepsItem>
      <StepsItem>
        <StepsMarker />
        <StepsContent>
          <StepsTitle>Style them with your own CSS</StepsTitle>
        </StepsContent>
      </StepsItem>
    </Steps>
  );
}
