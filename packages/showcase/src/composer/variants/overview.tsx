import { useAttachmentManager } from "@erbium-ui/react/attachment-manager";
import { composeComposerPlugins } from "@erbium-ui/react/composer";
import { readEditorAttachments } from "@erbium-ui/react/editor/reference";
import { Composer } from "@erbium/ui/blocks/composer";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupText } from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { serializeMarkdown } from "@erbium/ui/editor/editor";
import { useState } from "react";

import { simulateUpload } from "#uploading";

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
  const manager = useAttachmentManager({
    scope: "overview",
    upload: simulateUpload,
  });

  const [sent, setSent] = useState("");

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Composer.Root
        scopeKey={manager.scope}
        attachments={manager}
        target="page"
        allowAttachmentsOnly
        label="Prompt"
        preset={preset}
        onSubmit={({ operationId, snapshot }) => {
          const files = readEditorAttachments(snapshot.document);
          const markdown = serializeMarkdown(snapshot.document);
          setSent(
            [markdown, ...files.map((file) => file.label)]
              .filter(Boolean)
              .join("\n")
          );

          return { kind: "accepted", operationId };
        }}
      >
        <Composer.Frame>
          <Composer.Status />
          <Composer.Attachments manager={manager} />
          <Composer.Input placeholder="Ask anything or type / for commands" />
          <Composer.Suggestions label="Templates" sources={sources} />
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
      </Composer.Root>
      <output className="text-caption wrap-anywhere whitespace-pre-wrap">
        {sent}
      </output>
    </div>
  );
}
