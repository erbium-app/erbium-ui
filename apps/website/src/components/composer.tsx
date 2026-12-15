import {
  useAttachmentManager,
  useAttachments,
} from "@erbium-ui/react/attachment-manager";
import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import { Dropzone as Primitive } from "@erbium-ui/react/dropzone";
import { createMarkdownSerializer } from "@erbium-ui/react/editor/markdown";
import {
  createEditorReferenceExtensions,
  editorReferenceItem,
} from "@erbium-ui/react/editor/reference";
import { BorderBeam } from "@erbium/ui/blocks/border-beam";
import { Composer as PromptComposer } from "@erbium/ui/blocks/composer";
import { Dropzone, DropzoneOverlay } from "@erbium/ui/blocks/dropzone";
import { Button } from "@erbium/ui/components/button";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroupButton,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import { Kbd } from "@erbium/ui/components/kbd";
import { Textarea } from "@erbium/ui/components/textarea";
import {
  createComposerExtensions,
  Editor,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { useEditorDropzone } from "@erbium/ui/editor/editor-dropzone";
import { EditorSuggestionMenu } from "@erbium/ui/editor/editor-suggestion-menu";
import { Schema } from "effect";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Prompt } from "@/chat/schema";

import { useSelectionReceiver } from "./scratchpad";
import type { Quote } from "./scratchpad";

const serializeMarkdown = createMarkdownSerializer(
  createEditorReferenceExtensions()
);

const messageText = (prompt: string, quote: Quote | null) => {
  if (!quote || !quote.text.trim()) {
    return prompt.trim();
  }

  const lines = quote.text
    .split(/\r\n?|\n/u)
    .map((line) => `> ${line}`)
    .join("\n");

  return `${prompt.trim()}\n\n> ${quote.source}\n>\n${lines}`;
};

const ComposerValues = Schema.toStandardSchemaV1(
  Schema.Struct({ prompt: Prompt })
);

// The chat endpoint takes Markdown. Read small text files locally and include their
// contents as quoted context only when the user sends the prompt.
const rules = { accept: ".txt,.md,.markdown", maxSize: 64_000 };

const readText = async (file: File) => {
  const text = await file.text();

  if (!text.trim() || text.includes(String.fromCodePoint(0))) {
    throw new Error("Choose a nonempty text file.");
  }

  return text;
};

const fileContext = (manager: AttachmentManager<string>) =>
  manager
    .attachments()
    .map((ref) =>
      messageText("", {
        source: ref.label,
        text: manager.uploads.get(ref.id)?.result ?? "",
      })
    )
    .join("");

interface ComposerProps {
  /** Called with the trimmed prompt. The box clears once it resolves. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** A reply is streaming: the send button becomes a stop button. */
  busy?: boolean;
  onStop?: () => void;
  /** Only the active chat receives explicit scratchpad selections. */
  receiveSelection?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
}

/**
 * The prompt box. Enter sends and Shift+Enter starts a new line; an empty prompt is rejected by
 * the form, which shakes the box. While a reply streams, the send button stops it instead.
 */
const PromptForm = ({
  onSent,
  manager,
  intake,
  receiveSelection = false,
  onSubmit,
  busy = false,
  onStop,
  placeholder = "Ask the agent…",
  autoFocus = false,
}: ComposerProps & {
  onSent: () => void;
  manager: AttachmentManager<string>;
  intake: ReturnType<typeof useEditorDropzone>;
}) => {
  const editor = useEditorInstance();

  const files = useAttachments(manager);

  const blocked = useSyncExternalStore(
    manager.subscribe,
    () => manager.blockers().length > 0,
    () => false
  );

  const [quote, setQuote] = useState<Quote | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const version = useRef(0);

  // Snapshot before asynchronous validation can race edits to the prompt or quote.
  const pending = useRef<{
    doc: NonNullable<typeof editor>["state"]["doc"];
    context: string;
    version: number;
  } | null>(null);

  const changeQuote = useCallback((next: Quote | null) => {
    version.current += 1;
    setQuote(next);
    setPreview(null);
  }, []);

  useSelectionReceiver(
    receiveSelection,
    useCallback(
      (next: Quote) => {
        changeQuote(next);
        editor?.commands.focus();
      },
      [changeQuote, editor]
    )
  );

  useEffect(() => {
    const invalidate = () => {
      setPreview(null);
    };

    if (preview !== null) {
      editor?.on("update", invalidate);
    }

    return () => {
      editor?.off("update", invalidate);
    };
  }, [editor, preview]);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (autoFocus) {
      editor?.commands.focus();
    }
  }, [autoFocus, editor]);

  const form = useAppForm({
    defaultValues: { prompt: "" },
    onSubmit: async ({ value }) => {
      if (busy) {
        return;
      }

      const submitted = pending.current;

      if (!submitted) {
        return;
      }

      setFailed(false);

      try {
        await onSubmit(value.prompt.trim() + submitted.context);
      } catch {
        setFailed(true);

        return;
      }

      if (
        editor &&
        !editor.isDestroyed &&
        editor.state.doc === submitted.doc &&
        version.current === submitted.version
      ) {
        onSent();
      }
    },
    validators: { onDynamic: ComposerValues },
  });

  return (
    <Form
      form={form}
      onSubmitCapture={(event) => {
        if (busy || manager.blockers().length > 0 || form.state.isSubmitting) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      aria-label="Message the agent"
      onSubmit={() => {
        pending.current = editor
          ? {
              context: messageText("", quote) + fileContext(manager),
              doc: editor.state.doc,
              version: version.current,
            }
          : null;
        form.setFieldValue(
          "prompt",
          editor ? serializeMarkdown(editor.getJSON()) : ""
        );
      }}
    >
      {quote && (
        <div className="grid gap-related pb-2">
          <div className="flex items-center justify-between">
            <span className="text-caption">Selection from {quote.source}</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                changeQuote(null);
              }}
            >
              Remove quote
            </Button>
          </div>
          <Textarea
            aria-label="Quoted text"
            value={quote.text}
            onChange={(event) => {
              changeQuote({ ...quote, text: event.target.value });
            }}
          />
        </div>
      )}
      {(quote !== null || files.length > 0) && (
        <div className="grid gap-related pb-2">
          <Button
            type="button"
            size="sm"
            disabled={blocked}
            variant="ghost"
            onClick={() => {
              setPreview(
                preview === null && editor
                  ? messageText(serializeMarkdown(editor.getJSON()), quote) +
                      fileContext(manager)
                  : null
              );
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
      <form.AppField name="prompt">
        {(field) => (
          <field.Field>
            <Dropzone
              {...rules}
              target="page"
              onFiles={(batch, details) => {
                intake.attach(editor, batch, details);
              }}
            >
              <PromptComposer.Frame>
                <BorderBeam />
                {files.length > 0 && (
                  <EditorSuggestionMenu
                    label="Attachments"
                    scopeKey={JSON.stringify(files.map((file) => file.id))}
                    sources={{
                      "@": {
                        allowSpaces: true,
                        items: files.map((file) => editorReferenceItem(file)),
                      },
                    }}
                  />
                )}
                <PromptComposer.Attachments
                  manager={manager}
                  label="Attached text files"
                />
                <DropzoneOverlay className="rounded-lg">
                  Drop text or Markdown files
                </DropzoneOverlay>
                <PromptComposer.Input
                  placeholder={placeholder}
                  aria-invalid={!field.state.meta.isValid}
                  onBlur={field.handleBlur}
                />
                <PromptComposer.Toolbar>
                  <Primitive.Trigger
                    render={
                      <InputGroupButton aria-label="Attach text or Markdown files" />
                    }
                  >
                    Attach
                  </Primitive.Trigger>
                  <InputGroupText className="hidden sm:flex">
                    <Kbd>Shift</Kbd>
                    <Kbd>Enter</Kbd>
                    for a new line
                  </InputGroupText>
                  {busy ? (
                    <InputGroupButton
                      size="sm"
                      variant="secondary"
                      className="ms-auto"
                      onClick={onStop}
                    >
                      Stop
                    </InputGroupButton>
                  ) : (
                    <InputGroupButton
                      type="submit"
                      size="icon-sm"
                      variant="default"
                      className="ms-auto"
                      disabled={blocked}
                      aria-label="Send"
                    >
                      <Icon name="send" />
                    </InputGroupButton>
                  )}
                </PromptComposer.Toolbar>
              </PromptComposer.Frame>
            </Dropzone>
            <output className="block text-metadata text-error empty:hidden">
              {intake.rejected.length > 0 &&
                `Not added: ${intake.rejected.join(", ")}. Choose distinct text or Markdown files up to 64 KB each.`}
            </output>
            <field.FieldError />
            {failed && (
              <p role="alert" className="text-caption">
                Send unconfirmed. Check the conversation before retrying.
              </p>
            )}
          </field.Field>
        )}
      </form.AppField>
    </Form>
  );
};

const Draft = ({
  className,
  onSent,
  ...props
}: ComposerProps & { onSent: () => void }) => {
  const manager = useAttachmentManager({ scope: "prompt", upload: readText });
  const intake = useEditorDropzone(manager, rules);
  const { clipboard, onDocumentChange: handleDocumentChange } = intake;

  const extensions = useMemo(
    () =>
      createComposerExtensions({
        clipboard,
        extensions: createEditorReferenceExtensions(),
        onSubmit(editor) {
          editor.view.dom.closest("form")?.requestSubmit();
        },
      }),
    [clipboard]
  );

  return (
    <Editor
      label="Prompt"
      extensions={extensions}
      onDocumentChange={handleDocumentChange}
      className={className}
    >
      <PromptForm
        {...props}
        manager={manager}
        intake={intake}
        onSent={onSent}
      />
    </Editor>
  );
};

// A confirmed send releases local files and starts a fresh Undo history.
export const Composer = (props: ComposerProps) => {
  const [generation, setGeneration] = useState(0);

  return (
    <Draft
      {...props}
      key={generation}
      autoFocus={props.autoFocus === true || generation > 0}
      onSent={() => {
        setGeneration((current) => current + 1);
      }}
    />
  );
};
