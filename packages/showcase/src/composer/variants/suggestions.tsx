import { Composer } from "@erbium/ui/blocks/composer";
import { Message, MessageContent } from "@erbium/ui/components/message";
import { useState } from "react";

import { FollowUps, Suggestions } from "#composer/examples/suggestions";

const starters = [
  "Summarize the project",
  "List open issues",
  "Suggest a first contribution and explain how to test the change",
];

const followUps = ["Show me the files", "Write a test plan"];

export default function ComposerSuggestionsExample() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <Composer.Root
      className="grid w-full max-w-lg min-w-0 gap-related"
      label="Prompt"
      scopeKey="suggestions"
      onSubmit={() => {
        setSubmitted(true);
      }}
    >
      {submitted && (
        <Message>
          <MessageContent>
            <p>The first open issue is a missing test for draft recovery.</p>
            <FollowUps prompts={followUps} />
          </MessageContent>
        </Message>
      )}
      <Composer.Frame>
        <Composer.Input compact placeholder="Ask about this project" />
        <Composer.Toolbar />
      </Composer.Frame>
      {!submitted && <Suggestions prompts={starters} />}
    </Composer.Root>
  );
}
