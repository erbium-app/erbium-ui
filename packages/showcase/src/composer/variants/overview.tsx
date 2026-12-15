import type { ComposerPlugin } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupText } from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { useState } from "react";

import { simulateUpload } from "#uploading";

const plugins: ComposerPlugin[] = [
  {
    id: "commands",
    label: "Commands",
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
        state.doc.childCount === 1 && state.doc.firstChild?.content.size === 0
          ? "Write a test plan for this change"
          : null,
    },
  },
];

export default function ComposerExample() {
  const [sent, setSent] = useState("");

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Composer.Root
        scopeKey="overview"
        attachments={{ upload: simulateUpload, target: "page" }}
        allowAttachmentsOnly
        label="Prompt"
        plugins={plugins}
        onSubmit={({ markdown, references }) => {
          setSent(
            [
              markdown,
              ...references.flatMap((item) =>
                item.mentioned ? [] : [item.label]
              ),
            ]
              .filter(Boolean)
              .join("\n")
          );
        }}
      >
        <Composer.Frame>
          <Composer.Beam />
          <Composer.Status />
          <Composer.Attachments />
          <Composer.Input placeholder="Ask anything, @ for attachments, / for commands" />
          <Composer.Suggestions label="Commands and context" />
          <Composer.Toolbar>
            <Composer.Attach>
              <Icon name="plus" />
              Attach files
            </Composer.Attach>
            <InputGroupText className="hidden sm:flex">
              <Kbd>Tab</Kbd> Accept suggestion
            </InputGroupText>
            <Composer.Submit />
          </Composer.Toolbar>
          <Composer.DropOverlay />
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
      <output className="text-caption wrap-anywhere whitespace-pre-wrap">
        {sent}
      </output>
    </div>
  );
}
