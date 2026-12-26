import {
  createComposerQueue,
  createComposerStash,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type {
  ComposerMessage,
  ComposerPlugin,
} from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { useMemo } from "react";

import { useExampleRequests } from "#composer/examples/requests";
import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

const context = [
  { scope: "workspace", id: "brief", label: "Brief.md", kind: "file" },
];

const pluginsFor = (ask: () => boolean): ComposerPlugin[] => [
  {
    id: "commands",
    label: "Commands",
    commands: {
      items: [
        { id: "requests", label: "Review agent requests", action: ask },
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
  const { chat, prompts, send, steer } = useSimulatedChat();

  const { forms, permissions, requests, ask, renderRequest } =
    useExampleRequests();

  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const stash = useMemo(() => createComposerStash(), []);
  const plugins = useMemo(() => pluginsFor(ask), [ask]);

  const session = useComposerSession({
    chat: { ...chat, forms, permissions },
    queue,
    send,
    steer,
  });

  return (
    <Composer.Root
      scopeKey="overview"
      className="grid w-full max-w-lg min-w-0 gap-related"
      attachments={{
        // Keep the file locally so editing a queued prompt can restore it.
        upload: async (file, options) => {
          await simulateUpload(file, options);

          return file;
        },
        target: "page",
        largePaste: { minLength: 2000 },
      }}
      allowAttachmentsOnly
      label="Prompt"
      context={context}
      resolve={(reference) =>
        reference.scope === "workspace"
          ? {
              status: "ready",
              text: "Replace the route loader and cover the new behavior with tests.",
            }
          : undefined
      }
      plugins={plugins}
      session={session}
    >
      <Composer.Queue
        stash={stash}
        readUploads={({ attachments }) =>
          attachments.flatMap(({ id, result }) =>
            result instanceof File ? [{ id, result, file: result }] : []
          )
        }
      />
      <Composer.Stash stash={stash} />
      <Composer.Frame>
        <Composer.Beam />
        <Composer.Status />
        <Composer.DropOverlay />
        <Composer.Requests requests={requests} renderRequest={renderRequest}>
          <Composer.Input
            placeholder="Ask anything"
            suggestionsLabel="Commands and context"
          />
          <Composer.Toolbar>
            <Composer.Tools />
            <div className="ms-auto flex items-center gap-related">
              <ContextMeter used={82_000} limit={200_000} />
              <Composer.Stop />
              <Composer.Submit />
            </div>
          </Composer.Toolbar>
        </Composer.Requests>
      </Composer.Frame>
      <Composer.FileErrors />
      <Composer.PastedText />
      <Composer.Error />
      <output className="text-caption wrap-anywhere whitespace-pre-wrap empty:hidden">
        {prompts.join("\n")}
      </output>
    </Composer.Root>
  );
}
