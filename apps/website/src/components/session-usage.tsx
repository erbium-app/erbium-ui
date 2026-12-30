import type { SessionView } from "@erbium-ui/react/session";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";

import { inputLimits } from "@/chat/tools";

const validCount = (tokens: number) =>
  Number.isSafeInteger(tokens) && tokens >= 0;

export const SessionUsage = ({ view }: { view: SessionView }) => {
  const { turn, state, usage } = view;

  if (state !== "finished" || turn?.target.model === undefined) {
    return null;
  }

  const limit = inputLimits.get(turn.target.model);

  // A scripted attempt reports one model call. Summing calls would count repeated context.
  const sample = usage.findLast(
    ({ attemptId }) => attemptId === turn.attemptId
  )?.value;

  if (
    limit === undefined ||
    limit <= 0 ||
    !sample ||
    !validCount(sample.inputTokens)
  ) {
    return null;
  }

  return (
    <ContextMeter label="Last input" used={sample.inputTokens} limit={limit}>
      <p className="text-caption text-muted-foreground">
        Input tokens for the last demo response.
        {validCount(sample.outputTokens) &&
          ` The response used ${String(sample.outputTokens)} output tokens.`}
      </p>
    </ContextMeter>
  );
};
