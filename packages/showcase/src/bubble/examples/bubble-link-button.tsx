import {
  Bubble,
  BubbleContent,
  BubbleGroup,
} from "@erbium/ui/components/bubble";
import { toast } from "@erbium/ui/components/toast";

export default function BubbleLinkButtonExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Bubble variant="muted">
        <BubbleContent>How can I help you today?</BubbleContent>
      </Bubble>
      <BubbleGroup>
        <Bubble variant="tinted" align="end">
          <BubbleContent
            aria-label="Choose option"
            render={
              <button
                aria-label="Choose option"
                type="button"
                onClick={() => {
                  toast.add({ title: "You clicked forgot password" });
                }}
              />
            }
          >
            I forgot my password
          </BubbleContent>
        </Bubble>
        <Bubble variant="tinted" align="end">
          <BubbleContent
            aria-label="Choose option"
            render={
              <button
                aria-label="Choose option"
                type="button"
                onClick={() => {
                  toast.add({ title: "You clicked help with subscription" });
                }}
              />
            }
          >
            I need help with my subscription
          </BubbleContent>
        </Bubble>
        <Bubble variant="tinted" align="end">
          <BubbleContent
            aria-label="Choose option"
            render={
              <button
                aria-label="Choose option"
                type="button"
                onClick={() => {
                  toast.add({
                    title: "You clicked something else. Talk to a human.",
                  });
                }}
              />
            }
          >
            Something else. Talk to a human.
          </BubbleContent>
        </Bubble>
      </BubbleGroup>
    </div>
  );
}
