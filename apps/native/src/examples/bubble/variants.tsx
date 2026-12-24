import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@erbium/ui-native/components/bubble";
import { Text } from "@erbium/ui-native/components/text";

const Example = () => (
  <BubbleGroup>
    <Bubble variant="muted">
      <BubbleContent>Are we still on for three?</BubbleContent>
    </Bubble>
    <Bubble align="end">
      <BubbleContent>Yes, see you there.</BubbleContent>
      <BubbleReactions align="start">
        <Text>👍</Text>
      </BubbleReactions>
    </Bubble>
  </BubbleGroup>
);

export default Example;
