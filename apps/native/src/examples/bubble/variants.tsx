import {
  Bubble,
  BubbleContent,
  BubbleGroup,
} from "@erbium/ui-native/components/bubble";

const variants = [
  "default",
  "muted",
  "secondary",
  "tinted",
  "outline",
  "ghost",
  "error",
] as const;

const Example = () => (
  <BubbleGroup>
    {variants.map((variant) => (
      <Bubble key={variant} variant={variant}>
        <BubbleContent>{variant}</BubbleContent>
      </Bubble>
    ))}
  </BubbleGroup>
);

export default Example;
