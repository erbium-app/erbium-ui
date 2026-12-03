import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";

export default function BubbleAlignmentExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Bubble variant="muted">
        <BubbleContent>
          This bubble is aligned to the start. This is the default alignment.
        </BubbleContent>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>
          This bubble is aligned to the end. Use this for user messages.
        </BubbleContent>
      </Bubble>
    </div>
  );
}
