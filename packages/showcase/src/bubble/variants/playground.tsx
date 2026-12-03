import { Button as ButtonPrimitive } from "@base-ui/react/button";
import {
  BubbleContent,
  BubbleReactions,
  Bubble,
} from "@erbium/ui/components/bubble";
import type { ComponentProps } from "react";

interface PlaygroundProps {
  variant: NonNullable<ComponentProps<typeof Bubble>["variant"]>;
  align: "start" | "end";
  reactionSide: "top" | "bottom";
  reactionAlign: "start" | "end";
  contentAs: "text" | "button" | "link";
  className: string;
}

const contentElements = {
  button: <ButtonPrimitive aria-label="Reply" />,
  // oxlint-disable-next-line erbium-controls/use-component -- passed to BubbleContent's render prop
  link: <a href="#overview" aria-label="View details" />,
};

export const defaultProps = {
  align: "start",
  className: "",
  contentAs: "text",
  reactionAlign: "end",
  reactionSide: "bottom",
  variant: "default",
} satisfies PlaygroundProps;

export default function BubblePlaygroundExample(
  args: PlaygroundProps = defaultProps
) {
  return (
    <div className="flex w-80 flex-col">
      <Bubble
        variant={args.variant}
        align={args.align}
        className={args.className}
      >
        <BubbleContent
          aria-label="Choose option"
          render={
            args.contentAs === "text"
              ? undefined
              : contentElements[args.contentAs]
          }
        >
          How can I help you?
        </BubbleContent>
        <BubbleReactions side={args.reactionSide} align={args.reactionAlign}>
          <span className="sr-only">Thumbs up reaction</span>
          <span aria-hidden="true">👍</span>
        </BubbleReactions>
      </Bubble>
    </div>
  );
}
