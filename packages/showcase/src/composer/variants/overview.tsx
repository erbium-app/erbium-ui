import { composeComposerPlugins } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { InputGroupText } from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { serializeMarkdown } from "@erbium/ui/editor/editor";
import { useState } from "react";

const { preset, sources } = composeComposerPlugins([
  {
    id: "templates",
    label: "Templates",
    commands: {
      items: [
        {
          id: "review",
          label: "Review changes",
          text: "Review my latest changes for ",
        },
        {
          id: "plan",
          label: "Plan",
          text: "Create an implementation plan for ",
        },
      ],
    },
  },
  {
    id: "follow-up",
    label: "Follow-up",
    completion: {
      complete: ({ state }) =>
        state.doc.textContent === ""
          ? "Write a test plan for this change"
          : null,
    },
  },
]);

export default function ComposerExample() {
  const [sent, setSent] = useState("");

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Composer.Root
        scopeKey="overview"
        label="Prompt"
        preset={preset}
        onSubmit={({ operationId, snapshot }) => {
          setSent(serializeMarkdown(snapshot.document));

          return { kind: "accepted", operationId };
        }}
      >
        <Composer.Frame>
          <Composer.Status />
          <Composer.Input placeholder="Ask anything or type / for commands" />
          <Composer.Suggestions label="Templates" sources={sources} />
          <Composer.Toolbar>
            <InputGroupText>
              <Kbd>Tab</Kbd> Accept suggestion
            </InputGroupText>
            <Composer.Submit />
          </Composer.Toolbar>
        </Composer.Frame>
      </Composer.Root>
      <output className="text-caption wrap-anywhere whitespace-pre-wrap">
        {sent}
      </output>
    </div>
  );
}
