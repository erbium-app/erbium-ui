import type {
  SessionComposerOptions,
  ComposerDraft,
  ComposerMessage,
  ComposerPlugin,
  ComposerSession,
  ComposerStash,
  ComposerUpload,
} from "@erbium-ui/react/composer";
import {
  useComposerActions,
  useComposerAttachments,
  useComposerAvailability,
  useComposerTypingFocus,
} from "@erbium-ui/react/composer";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { sessionControl } from "@erbium-ui/react/session";
import type { Question, Control, Capabilities } from "@erbium-ui/react/session";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Textarea } from "@erbium/ui/components/textarea";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { Schema } from "effect";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Prompt } from "@/chat/schema";
import {
  uploadImage,
  uploadedFile,
  capabilities as defaults,
} from "@/chat/tools";

import type { GeneratedImage } from "./transcript";

const plugins: ComposerPlugin[] = [
  {
    id: "commands",
    label: "Commands",
    commands: {
      items: [
        { id: "list", label: "List files", text: "List the workspace files " },
        { id: "read", label: "Read a file", text: "Read the file " },
        { id: "explain", label: "Explain", text: "Explain how " },
        {
          id: "generate",
          label: "Generate images",
          text: "Generate an image of ",
        },
      ],
    },
  },
  {
    id: "suggestion",
    label: "Suggestion",
    completion: {
      complete: ({ state }) =>
        state.doc.childCount === 1 && state.doc.firstChild?.content.size === 0
          ? "What files are in the workspace?"
          : null,
    },
  },
];

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

export const promptScope = "prompt";

const attachments = {
  accept: "image/png,image/jpeg,image/gif,image/webp",
  maxSize: 4_000_000,
  upload: uploadImage,
  target: "page" as const,
  largePaste: { minLength: 4000 },
};

type Snapshot = ComposerMessage<unknown>;

const promptText = ({ markdown, attachments: sent }: Snapshot) =>
  [
    markdown.trim(),
    ...sent.flatMap(({ kind, id, label, result }) =>
      result === null ? [`Referencing ${kind} ${id}: ${label}`] : []
    ),
  ]
    .filter(Boolean)
    .join("\n\n");

const readUploads = ({ attachments: sent }: Snapshot): ComposerUpload[] =>
  sent.flatMap(({ id, result }) => {
    const file = uploadedFile(result);

    return file ? [{ file, id, result }] : [];
  });

const describePrompt = (message: Snapshot) =>
  [
    promptText(message),
    ...message.attachments.flatMap(({ label, result }) =>
      result === null ? [] : [`Attached: ${label}`]
    ),
  ].join("\n\n");

interface ComposerProps {
  blocked?: boolean;
  images?: readonly GeneratedImage[];
  capabilities?: Capabilities;
  session: ComposerSession<Snapshot>;
  stash?: ComposerStash;
  placeholder?: string;
  autoFocus?: boolean;
  entrance?: boolean;
  className?: string;
  context?: readonly EditorReference[];
  attached?: readonly EditorReference[];
  resolve?: ReferencePreviewResolver;
  history?: readonly ComposerDraft[];
  restoreDraft?: () => ComposerDraft | null;
  onDraftChange?: (draft: ComposerDraft | null) => void;
  children: React.ReactNode;
}

const usePromptForm = () =>
  useAppForm({
    defaultValues: { prompt: "" },
    validators: { onDynamic: ComposerValues },
  });

type PanelValue = Pick<ComposerProps, "entrance" | "placeholder" | "stash"> & {
  form: ReturnType<typeof usePromptForm>;
  preview: string | null;
  setPreview: (value: string | null) => void;
};

const Panel = createContext<PanelValue | null>(null);

const PromptForm = ({ children }: { children: React.ReactNode }) => {
  const { form, preview, setPreview } = usePanel();
  const { submit, snapshot } = useComposerActions();
  const { attachments: sending } = useComposerAttachments();
  const availability = useComposerAvailability();
  const blocked = availability !== "ready" && availability !== "empty";

  return (
    <Form
      form={form}
      aria-label="Message the agent"
      onSubmitCapture={(event) => {
        event.preventDefault();
        event.stopPropagation();
        submit();
      }}
    >
      {sending.length > 0 && (
        <div className="grid gap-related pb-2">
          <Button
            type="button"
            size="sm"
            disabled={blocked}
            variant="ghost"
            onClick={() => {
              const message = preview === null ? snapshot() : null;
              setPreview(message ? describePrompt(message) : null);
            }}
          >
            {preview === null ? "Preview message" : "Hide preview"}
          </Button>
          {preview !== null && (
            <Textarea
              readOnly
              aria-label="Message preview"
              value={preview}
              className="max-h-40 overflow-auto"
            />
          )}
        </div>
      )}

      {children}
    </Form>
  );
};

const hasTouchKeyboard = () =>
  "matchMedia" in globalThis && matchMedia("(pointer: coarse)").matches;

const FocusOnMount = ({ enabled }: { enabled: boolean }) => {
  const editor = useEditorInstance();
  const settled = useRef(!enabled);
  useComposerTypingFocus();

  useEffect(() => {
    if (editor && !settled.current && !hasTouchKeyboard()) {
      settled.current = true;
      editor.commands.focus();
    }
  }, [editor]);

  return null;
};

const usePanel = () => {
  const value = use(Panel);

  if (value === null) {
    throw new Error("ComposerPanel must be inside a Composer.");
  }

  return value;
};

const Request = ({
  q,
  options,
}: {
  q: Question;
  options: SessionComposerOptions;
}) => {
  const [answer, setAnswer] = useState("");

  const send = async (control: Control) => {
    const action = sessionControl(options, control);

    if (action) {
      await options.onAction(action, crypto.randomUUID());
    }
  };

  const reply = (text: string) => {
    send({ _tag: "Reply", questionId: q.id, text }).catch(options.onError);
  };

  if (q._tag === "Approval") {
    return (
      <div>
        {q.prompt} <code>{q.tool}</code>
        {[false, true].map((approved) => (
          <Button
            type="button"
            key={String(approved)}
            onClick={() => {
              send({ _tag: "Decision", questionId: q.id, approved }).catch(
                options.onError
              );
            }}
          >
            {approved ? "Allow once" : "Reject"}
          </Button>
        ))}
      </div>
    );
  }

  if (q._tag !== "Input" || q.audience !== "person") {
    return null;
  }

  return (
    <div>
      {q.prompt}
      {q.choices.map((text) => (
        <Button
          type="button"
          key={text}
          onClick={() => {
            reply(text);
          }}
        >
          {text}
        </Button>
      ))}
      <Textarea
        aria-label="Answer"
        value={answer}
        onChange={(event) => {
          setAnswer(event.target.value);
        }}
      />
      <Button
        type="button"
        disabled={!answer.trim()}
        onClick={() => {
          reply(answer);
        }}
      >
        Reply
      </Button>
    </div>
  );
};

export const ComposerPanel = (
  options: SessionComposerOptions & {
    usage?: React.ReactNode;
    settings?: React.ReactNode;
  }
) => {
  const { view } = options;

  const requests = view.questions.filter((q) => {
    if (q._tag === "Approval") {
      return (
        sessionControl(options, {
          _tag: "Decision",
          approved: false,
          questionId: q.id,
        }) !== null
      );
    }

    return (
      q._tag === "Input" &&
      q.audience === "person" &&
      sessionControl(options, { _tag: "Reply", text: "", questionId: q.id }) !==
        null
    );
  });

  const { form, entrance, placeholder, stash } = usePanel();

  return (
    <PromptForm>
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <PromptComposer.Queue
              readUploads={readUploads}
              className="max-h-40 overflow-y-auto"
              stash={stash}
            />
            {stash && <PromptComposer.Stash stash={stash} />}
            <PromptComposer.Frame>
              <PromptComposer.Beam entrance={entrance} />
              <PromptComposer.Status />
              <PromptComposer.DropOverlay className="rounded-lg">
                Drop images
              </PromptComposer.DropOverlay>
              <PromptComposer.Requests
                requests={requests}
                renderRequest={(q) => (
                  <Request key={q.id} q={q} options={options} />
                )}
              >
                <PromptComposer.Input
                  placeholder={placeholder}
                  suggestionsLabel="Commands and attachments"
                  aria-invalid={!field.state.meta.isValid}
                  onBlur={field.handleBlur}
                />
                <PromptComposer.Toolbar className="@container flex-wrap gap-y-tight">
                  <PromptComposer.Tools labels={{ files: "Images" }} />
                  {options.settings}
                  <div className="ms-auto flex shrink-0 items-center gap-related">
                    {options.usage}
                    <PromptComposer.Stop />
                    <PromptComposer.Submit />
                  </div>
                </PromptComposer.Toolbar>
              </PromptComposer.Requests>
            </PromptComposer.Frame>
            <PromptComposer.FileErrors />
            <PromptComposer.PastedText />
            <field.FieldError />
            <PromptComposer.Error />
          </field.Field>
        )}
      </form.AppField>
    </PromptForm>
  );
};

export const Composer = ({
  blocked = false,
  images,
  capabilities = defaults,
  className,
  session,
  stash,
  entrance = true,
  placeholder = "Ask the agent",
  autoFocus = false,
  context,
  attached,
  resolve,
  history,
  restoreDraft,
  onDraftChange,
  children,
}: ComposerProps) => {
  const [preview, setPreview] = useState<string | null>(null);

  const form = usePromptForm();

  const validate = async (prompt: string) => {
    form.setFieldValue("prompt", prompt);
    await form.handleSubmit();

    return form.state.isValid;
  };

  const panel = useMemo(
    () => ({ entrance, form, placeholder, preview, setPreview, stash }),
    [entrance, form, placeholder, preview, stash]
  );

  return (
    <PromptComposer.Root
      scopeKey={promptScope}
      blocked={blocked}
      label="Prompt"
      className={className}
      attachments={capabilities.images ? attachments : undefined}
      allowAttachmentsOnly
      plugins={plugins}
      context={context}
      attached={attached}
      resolve={resolve}
      history={history}
      restoreDraft={restoreDraft}
      onDraftChange={onDraftChange}
      session={session}
      onEmpty={() => {
        void validate("");
      }}
      onDocumentChange={() => {
        setPreview(null);
      }}
      onClear={() => {
        form.reset();
      }}
      delivery={{
        submit: async ({ intent, operationId, snapshot }) =>
          (await validate(describePrompt(snapshot)))
            ? await session.submit(
                {
                  ...snapshot,
                  attachments: snapshot.attachments.map((a) =>
                    a.result === null
                      ? {
                          ...a,
                          result:
                            images?.find((image) => image.id === a.id)?.file ??
                            null,
                        }
                      : a
                  ),
                },
                { intent, operationId }
              )
            : { operationId, kind: "rejected", reason: "" },
      }}
    >
      <FocusOnMount enabled={autoFocus} />
      <Panel value={panel}>{children}</Panel>
    </PromptComposer.Root>
  );
};
