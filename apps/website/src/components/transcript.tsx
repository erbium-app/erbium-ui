/* oxlint-disable eslint/no-nested-ternary, anti-slop/no-unknown-parameters, anti-slop/no-runtime-typeof, anti-slop/no-unsafe-dictionary-type, sonarjs/expression-complexity -- a transcript maps OpenCode message variants and parsed tool payloads to rows. */
import {
  useComposerActions,
  useComposerAttachments,
  readComposerDraft,
} from "@erbium-ui/react/composer";
import {
  editorReferenceKey,
  projectEditorReferences,
  readEditorAttachments,
  restoreEditorReferences,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  readTextPreview,
  TEXT_PREVIEW_BYTES,
} from "@erbium-ui/react/reference-preview";
import { useDomSelectionSource } from "@erbium-ui/react/selection-popover";
import {
  isResponseBusy,
  sessionErrorText,
} from "@erbium-ui/react/streaming-response";
import type {
  PromptFileAttachment,
  SessionMessageAssistant,
  SessionMessageAssistantReasoning,
  SessionMessageAssistantTool,
  SessionMessageToolStateStatus,
  SessionStatus,
} from "@erbium-ui/react/streaming-response";
import { CodeBlock } from "@erbium/ui/blocks/code-block";
import { CopyButton, CopyMenuItem } from "@erbium/ui/blocks/copy-button";
import {
  LightboxTrigger,
  useLightboxTriggerContext,
} from "@erbium/ui/blocks/lightbox";
import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixMotionName } from "@erbium/ui/blocks/matrix";
import {
  ReferenceAttachment,
  ReferenceMention,
  ReferencePreview,
} from "@erbium/ui/blocks/reference-preview";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import {
  StreamingResponse,
  StreamingResponseError,
} from "@erbium/ui/blocks/streaming-response";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@erbium/ui/blocks/trace";
import { AttachmentGroup } from "@erbium/ui/components/attachment";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
import { Marker, MarkerContent } from "@erbium/ui/components/marker";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageGroup,
} from "@erbium/ui/components/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import {
  SelectionPopover,
  SelectionPopoverToolbar,
} from "@erbium/ui/components/selection-popover";
import {
  TableOfContentsRoot,
  useEntriesSource,
} from "@erbium/ui/components/table-of-contents";
import type { TableOfContentsEntry } from "@erbium/ui/components/table-of-contents";
import { toast } from "@erbium/ui/components/toast";
import { ToolbarButton } from "@erbium/ui/components/toolbar";
import { Option, Schema } from "effect";
import { Fragment, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import {
  GeneratedImage as GeneratedImageSchema,
  ReadFileInput,
} from "@/chat/tools";
import type { AgentMessage } from "@/chat/tools";
import { promptScope } from "@/components/composer";
import {
  PromptOutline,
  promptTarget,
  promptTitle,
} from "@/components/prompt-outline";

type AssistantPart = SessionMessageAssistant["content"][number];

type ThinkingPart = SessionMessageAssistantReasoning;

type ToolPart = SessionMessageAssistantTool;

type MediaFile = PromptFileAttachment;

/** An image the agent generated, as its tool returns it. */
export type GeneratedImage = typeof GeneratedImageSchema.Type;

const idleStatus: SessionStatus = { type: "idle" };

// Where an image or file can be shown from: inline bytes as a data URL, or its URL.
const sourceUrl = (file: MediaFile) =>
  file.source.type === "uri"
    ? file.source.uri
    : file.data === ""
      ? undefined
      : `data:${file.mime};base64,${file.data}`;

// Base64 for one byte more than a preview holds, which tells it is cut, in groups of four.
const previewLength = Math.ceil((TEXT_PREVIEW_BYTES + 1) / 3) * 4;

const decodeText = (file: MediaFile) => {
  if (file.source.type !== "inline") {
    return null;
  }

  try {
    const bytes = Uint8Array.from(
      atob(file.data.slice(0, previewLength)),
      (character) => character.codePointAt(0) ?? 0
    );

    return readTextPreview(file.mime, bytes);
  } catch {
    // Bytes that are not Base64 have no quick look.
    return null;
  }
};

const fileKeys = (file: MediaFile) => [
  ...(file.description === undefined ? [] : [file.description]),
  ...(file.name === undefined ? [] : [file.name]),
];

const promptMedia = (message: AgentMessage) =>
  message.type === "user"
    ? new Map(
        (message.files ?? []).flatMap((file) =>
          fileKeys(file).map((key) => [key, file] as const)
        )
      )
    : new Map<string, MediaFile>();

const promptResolver = (
  message: AgentMessage,
  chat: ReferencePreviewResolver
): ReferencePreviewResolver => {
  const media = promptMedia(message);

  return (reference) => {
    const file =
      reference.scope === promptScope
        ? (media.get(reference.id) ?? media.get(reference.label))
        : undefined;

    if (!file) {
      return reference.scope === promptScope
        ? { status: "unavailable" }
        : chat(reference);
    }

    const url = sourceUrl(file);
    const src = file.mime.startsWith("image/") ? url : undefined;

    return src === undefined
      ? {
          file: url === undefined ? undefined : { src: url, type: file.mime },
          source: file.mime,
          status: "ready",
          text: decodeText(file) ?? undefined,
        }
      : {
          image: { alt: reference.label, src },
          source: "Sent with this prompt",
          status: "ready",
          thumbnail: src,
        };
  };
};

/** The drafts of a chat's prompts, oldest first, for the composer to recall. */
export const sentDrafts = (messages: readonly AgentMessage[]) =>
  messages.flatMap((message) => {
    const stored: unknown = message.metadata?.draft;

    return message.type === "user" ? (readComposerDraft(stored) ?? []) : [];
  });

const draftOf = (stored: unknown) => {
  const draft = readComposerDraft(stored);

  if (!draft) {
    return null;
  }

  try {
    const document = restoreEditorReferences(draft.document, () => true);
    const { parts, references } = projectEditorReferences(document);
    const entries = new Map(references.map((entry) => [entry.key, entry]));

    return {
      attachments: readEditorAttachments(document),
      // Parts never reorder, so a place in the text is a stable key.
      pieces: parts.map((part, position) => ({
        key: `${part.type}-${String(position)}`,
        reference:
          part.type === "reference" ? entries.get(part.key) : undefined,
        text: part.type === "text" ? part.text : "",
      })),
    };
  } catch {
    // A draft that cannot be projected shows as its text.
    return null;
  }
};

const textOf = (message: AgentMessage) => {
  if (
    message.type === "user" ||
    message.type === "system" ||
    message.type === "synthetic"
  ) {
    return message.text;
  }

  if (message.type === "assistant") {
    return message.content
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("");
  }

  return "";
};

const PromptTurn = ({
  message,
  resolve,
  actions,
}: {
  message: AgentMessage;
  resolve: ReferencePreviewResolver;
  actions: boolean;
}) => {
  const text = textOf(message);

  const sent =
    message.type === "user" ? draftOf(message.metadata?.draft) : null;

  const turn = (
    <Message align="end">
      <MessageContent>
        {sent && sent.attachments.length > 0 ? (
          <AttachmentGroup aria-label="Prompt attachments">
            {sent.attachments.map((reference) => (
              <ReferenceAttachment
                key={editorReferenceKey(reference)}
                reference={reference}
                size="sm"
              />
            ))}
          </AttachmentGroup>
        ) : null}
        <Bubble variant="muted">
          <BubbleContent className="whitespace-pre-wrap">
            {sent
              ? sent.pieces.map(({ key, reference, text: piece }) =>
                  reference ? (
                    <ReferenceMention key={key} reference={reference} />
                  ) : (
                    <Fragment key={key}>{piece}</Fragment>
                  )
                )
              : text}
          </BubbleContent>
        </Bubble>
        {actions ? (
          <MessageActions aria-label="Prompt actions">
            <MessageAction label="Copy" render={<CopyButton value={text} />} />
          </MessageActions>
        ) : null}
      </MessageContent>
    </Message>
  );

  return sent ? (
    <ReferencePreview resolve={promptResolver(message, resolve)}>
      {turn}
    </ReferencePreview>
  ) : (
    turn
  );
};

/** What a reply says, without its steps: the text parts, one paragraph apart. */
const replyTextOf = (parts: readonly AssistantPart[]) =>
  parts
    .flatMap((part) =>
      part.type === "text" && part.text.trim() !== "" ? [part.text] : []
    )
    .join("\n\n");

const ReplyActions = ({
  text,
  status,
  onRetry,
}: {
  text: string;
  status: SessionStatus;
  onRetry?: (() => void) | undefined;
}) => (
  <MessageActions aria-label="Reply actions" status={status}>
    <MessageAction
      label="Copy"
      disabled={text === ""}
      render={<CopyButton value={text} />}
    />
    {onRetry === undefined ? null : (
      <MessageAction label="Retry" onClick={onRetry}>
        <Icon name="refresh-ccw" />
      </MessageAction>
    )}
  </MessageActions>
);

const ThinkingStep = ({
  part,
  running,
}: {
  part: ThinkingPart;
  running: boolean;
}) => {
  const [open, setOpen] = useState<boolean>();

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={running ? "streaming" : "completed"}>
          {running ? (
            <TraceIcon>
              <Matrix motion="spiral" />
            </TraceIcon>
          ) : null}
          <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {part.text}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

interface ToolView {
  motion: MatrixMotionName;
  title: string;
  description?: string;
  output?: ReactNode;
}

const isReadFileInput = Schema.is(ReadFileInput);

const ListFilesOutput = Schema.Struct({ paths: Schema.Array(Schema.String) });
const ReadFileOutput = Schema.Struct({ content: Schema.String });

const decodeJson = (text: string) => {
  try {
    // SAFETY: parsed JSON is validated by the schema call that follows.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- parsed JSON boundary.
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const completedText = (tool: ToolPart) =>
  tool.state.status === "completed"
    ? tool.state.content
        .flatMap((item) => (item.type === "text" ? [item.text] : []))
        .join("")
    : "";

const generatedImages = (tool: ToolPart) => {
  if (tool.name !== "generate_image" || tool.state.status !== "completed") {
    return [];
  }

  return (
    Option.getOrNull(
      Schema.decodeUnknownOption(Schema.Array(GeneratedImageSchema))(
        tool.state.metadata?.images
      )
    ) ?? []
  );
};

const describeGeneration = (
  tool: ToolPart,
  running: boolean,
  failed: boolean
): ToolView => {
  const images = generatedImages(tool);
  let title = "Generated images";

  if (running) {
    title = "Generating images";
  } else if (failed) {
    title = "Couldn't generate images";
  }

  return {
    description:
      images.length === 0 ? undefined : `${String(images.length)} images`,
    motion: "bloom",
    title,
  };
};

const describeTool = (
  tool: ToolPart,
  running: boolean,
  failed: boolean
): ToolView => {
  const done = tool.state.status === "completed";

  if (tool.name === "list_files") {
    const output = done
      ? Option.getOrNull(
          Schema.decodeUnknownOption(ListFilesOutput)(
            decodeJson(completedText(tool))
          )
        )
      : null;

    const paths = output?.paths;

    return {
      description:
        paths === undefined ? undefined : `${String(paths.length)} files`,
      motion: "radar",
      output:
        paths === undefined ? undefined : (
          <CodeBlock code={paths.join("\n")} language="text" />
        ),
      title: running ? "Listing files" : "Listed files",
    };
  }

  if (tool.name === "generate_image") {
    return describeGeneration(tool, running, failed);
  }

  const input = typeof tool.state.input === "string" ? {} : tool.state.input;
  const path = isReadFileInput(input) ? input.path : "a file";

  const output = done
    ? Option.getOrNull(
        Schema.decodeUnknownOption(ReadFileOutput)(
          decodeJson(completedText(tool))
        )
      )
    : null;

  const content = output?.content;
  let title = `Read ${path}`;

  if (running) {
    title = `Reading ${path}`;
  } else if (failed) {
    title = `Couldn't read ${path}`;
  }

  return {
    motion: "scan",
    output:
      content === undefined ? undefined : (
        <CodeBlock code={content} language="ts" />
      ),
    title,
  };
};

const toolDetail = (
  tool: ToolPart,
  view: ToolView,
  failed: boolean
): ReactNode => {
  if (failed && tool.state.status === "error") {
    return tool.state.error.message;
  }

  if (tool.state.status === "streaming") {
    return <CodeBlock code={tool.state.input} language="text" wrap />;
  }

  if (tool.state.status === "running") {
    return (
      <CodeBlock
        code={JSON.stringify(tool.state.metadata)}
        language="json"
        wrap
      />
    );
  }

  return view.output;
};

const ToolStep = ({ tool, live }: { tool: ToolPart; live: boolean }) => {
  const failed = tool.state.status === "error";

  const running =
    live &&
    !failed &&
    (tool.state.status === "streaming" || tool.state.status === "running");

  const view = describeTool(tool, running, failed);

  // A stopped run leaves its unfinished calls in their last state, so they settle with it.
  const status: SessionMessageToolStateStatus =
    live || failed ? tool.state.status : "completed";

  const detail = toolDetail(tool, view, failed);

  const line = (
    <TraceLine status={status}>
      {running ? (
        <TraceIcon>
          <Matrix motion={view.motion} />
        </TraceIcon>
      ) : null}
      <TraceTitle>{view.title}</TraceTitle>
      {view.description === undefined ? null : (
        <TraceDescription>{view.description}</TraceDescription>
      )}
    </TraceLine>
  );

  return (
    <TraceCollapsible disabled={detail === undefined}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>{detail}</TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

/** The images of a finished generation, or none for any other part. */
const imagesOf = (part: AssistantPart): readonly GeneratedImage[] =>
  part.type === "tool" ? generatedImages(part) : [];

/** Every image the agent generated in these parts, in the order it made them. */
export const generatedImagesOf = (parts: readonly AssistantPart[]) =>
  parts.flatMap(imagesOf);

/** The scope of the agent's images, as the composer references them. */
const imageScope = "generated-image";

/** A generated image as a reference the composer can mention or attach. */
export const imageReference = (image: GeneratedImage): EditorReference => ({
  id: image.id,
  kind: "image",
  label: image.alt,
  scope: imageScope,
});

/** How the composer draws the chat's images: ready, from their own pictures. */
export const resolveImages = (
  images: readonly GeneratedImage[]
): ReferencePreviewResolver => {
  const byId = new Map(images.map((image) => [image.id, image]));

  return (reference) => {
    const image =
      reference.scope === imageScope ? byId.get(reference.id) : undefined;

    return (
      image && {
        full: { height: image.height, src: image.src, width: image.width },
        image: { alt: image.alt, src: image.src },
        label: image.alt,
        source: "Generated",
        status: "ready",
      }
    );
  };
};

// The generated images are SVG data URLs, so the file is the decoded markup.
const imageFile = (image: GeneratedImage) =>
  new File(
    [decodeURIComponent(image.src.slice(image.src.indexOf(",") + 1))],
    `${image.id}.svg`,
    { type: "image/svg+xml" }
  );

const subscribeToNothing = () => () => {
  // The answer never changes.
};

const useCanShare = () =>
  useSyncExternalStore(
    subscribeToNothing,
    () => "share" in navigator,
    () => false
  );

const shareImage = async (image: GeneratedImage) => {
  const file = imageFile(image);

  try {
    await navigator.share(
      navigator.canShare({ files: [file] })
        ? { files: [file], title: image.alt }
        : { title: image.alt, url: location.href }
    );
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) {
      toast.add({ title: "Couldn’t share", type: "error" });
      reportError(error);
    }
  }
};

// oxlint-disable-next-line eslint/require-await -- the address is ready at once; only the signature is async.
const pageAddress = async () => location.href;

const TriggerImage = ({
  children,
}: {
  children: (ref?: React.Ref<HTMLImageElement>) => ReactElement;
}) => {
  const trigger = useLightboxTriggerContext();

  return children(trigger?.imageRef);
};

const ImageActions = ({ image }: { image: GeneratedImage }) => {
  const { attach } = useComposerAttachments();
  const canShare = useCanShare();

  return (
    <ContextMenuContent align="start">
      <MenuList>
        <MenuItem
          onClick={() => {
            attach(imageReference(image));
          }}
        >
          <Icon name="image-01" />
          Reference image
        </MenuItem>
        <CopyMenuItem value={image.id}>Copy ID</CopyMenuItem>
        {canShare ? (
          <MenuItem
            onClick={() => {
              void shareImage(image);
            }}
          >
            <Icon name="share-01" />
            Share
          </MenuItem>
        ) : (
          <CopyMenuItem value={pageAddress} successLabel="Link copied">
            Copy link
          </CopyMenuItem>
        )}
      </MenuList>
    </ContextMenuContent>
  );
};

const GeneratedImages = ({
  images,
  openable,
}: {
  images: readonly GeneratedImage[];
  openable: boolean;
}) =>
  images.length === 0 ? null : (
    <div className="flex flex-wrap gap-related">
      {images.map((image) => {
        const picture = (ref?: React.Ref<HTMLImageElement>) => (
          <img
            ref={ref}
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            className="h-48 w-auto rounded-xl object-cover"
          />
        );

        return openable ? (
          <ContextMenu key={image.id}>
            <ContextMenuTrigger
              render={
                <LightboxTrigger
                  itemId={image.id}
                  aria-label={`Open ${image.alt}`}
                  className="rounded-xl"
                />
              }
            >
              <TriggerImage>{picture}</TriggerImage>
            </ContextMenuTrigger>
            <ImageActions image={image} />
          </ContextMenu>
        ) : (
          <span key={image.id} className="image-hairline rounded-xl">
            {picture()}
          </span>
        );
      })}
    </div>
  );

interface Step {
  key: string;
  part: ThinkingPart | ToolPart;
}

type Segment =
  | { key: string; kind: "steps"; steps: Step[] }
  | { key: string; kind: "text"; content: string };

/** Consecutive reasoning and tool calls share one trace; text between them breaks it. */
const segmentsOf = (parts: readonly AssistantPart[]) => {
  const segments: Segment[] = [];

  for (const [position, part] of parts.entries()) {
    const last = segments.at(-1);

    if (part.type === "text") {
      if (part.text.trim() !== "") {
        segments.push({
          content: part.text,
          key: `text-${String(position)}`,
          kind: "text",
        });
      }
    } else if (part.type === "reasoning" || part.type === "tool") {
      const step = {
        key: part.type === "tool" ? part.id : `thinking-${String(position)}`,
        part,
      };

      if (last?.kind === "steps") {
        last.steps.push(step);
      } else {
        segments.push({
          key: `steps-${String(position)}`,
          kind: "steps",
          steps: [step],
        });
      }
    }
  }

  return segments;
};

const isStepOver = ({ part }: Step) =>
  part.type === "reasoning"
    ? part.time?.completed !== undefined
    : part.state.status === "completed" || part.state.status === "error";

const noticeText = (notice: Exclude<AgentMessage, { type: "assistant" }>) => {
  if (notice.type === "compaction") {
    if (notice.status === "failed") {
      return "Compaction failed";
    }

    return notice.status === "running"
      ? "Compacting the conversation"
      : "Conversation compacted";
  }

  if (notice.type === "agent-switched") {
    return `Switched to agent ${notice.agent}`;
  }

  if (notice.type === "model-switched") {
    return `Switched model to ${notice.model.id}`;
  }

  if (notice.type === "system" || notice.type === "synthetic") {
    return notice.text;
  }

  return notice.type === "shell" ? notice.command : "";
};

const ReplyTurn = ({
  replies,
  status = idleStatus,
  error,
  actions = true,
  onRetry,
}: {
  replies: readonly AgentMessage[];
  status?: SessionStatus;
  error?: ReactNode;
  actions?: boolean;
  onRetry?: (() => void) | undefined;
}) => {
  const live = isResponseBusy(status);

  const assistants = replies.filter(
    (reply): reply is SessionMessageAssistant => reply.type === "assistant"
  );

  const parts = assistants.flatMap((assistant) => assistant.content);
  const lastAssistant = assistants.at(-1);

  const errorText =
    error ??
    (lastAssistant?.error === undefined
      ? undefined
      : sessionErrorText(lastAssistant.error));

  const segments = segmentsOf(parts);
  const last = segments.at(-1);
  const lastPart = parts.at(-1);

  const notices = replies.filter(
    (reply) => reply.type !== "assistant" && reply.type !== "idle"
  );

  const waiting =
    live &&
    (segments.length === 0 ||
      (last?.kind === "steps" && last.steps.every(isStepOver)));

  if (
    parts.length === 0 &&
    notices.length === 0 &&
    !live &&
    errorText === undefined
  ) {
    return null;
  }

  return (
    <Message>
      <MessageContent>
        <MessageGroup className="gap-group">
          {notices.map((notice) => (
            <Marker key={notice.id} variant="separator">
              <MarkerContent>{noticeText(notice)}</MarkerContent>
            </Marker>
          ))}
          {segments.map((segment) => {
            if (segment.kind === "text") {
              return (
                <StreamingResponse
                  error={segment === last ? errorText : undefined}
                  key={segment.key}
                  status={segment === last ? status : idleStatus}
                  text={segment.content}
                />
              );
            }

            return (
              <Fragment key={segment.key}>
                <Trace>
                  {segment.steps.map(({ key, part }) =>
                    part.type === "reasoning" ? (
                      <ThinkingStep
                        key={key}
                        part={part}
                        running={live && part === lastPart}
                      />
                    ) : (
                      <ToolStep key={key} live={live} tool={part} />
                    )
                  )}
                </Trace>
                <GeneratedImages
                  images={generatedImagesOf(
                    segment.steps.map(({ part }) => part)
                  )}
                  openable={actions}
                />
              </Fragment>
            );
          })}
          {waiting ? <StreamingResponse status={status} /> : null}
          {errorText !== undefined && last?.kind !== "text" ? (
            <StreamingResponseError>{errorText}</StreamingResponseError>
          ) : null}
        </MessageGroup>
        {actions ? (
          <ReplyActions
            onRetry={onRetry}
            status={status}
            text={replyTextOf(parts)}
          />
        ) : null}
      </MessageContent>
    </Message>
  );
};

interface Turn {
  prompt: AgentMessage;
  replies: AgentMessage[];
}

const turnsOf = (messages: readonly AgentMessage[]) => {
  const turns: Turn[] = [];

  for (const message of messages) {
    if (message.type === "user") {
      turns.push({ prompt: message, replies: [] });
    } else if (message.type !== "idle") {
      turns.at(-1)?.replies.push(message);
    }
  }

  return turns;
};

interface TranscriptTurnsProps {
  messages: readonly AgentMessage[];
  status: SessionStatus;
  error?: ReactNode;
  targets?: boolean;
  actions?: boolean;
  onRetry?: () => void;
}

export const TranscriptTurns = ({
  messages,
  status,
  error,
  targets = true,
  actions = true,
  onRetry,
}: TranscriptTurnsProps) => {
  const turns = turnsOf(messages);

  const resolve = resolveImages(
    messages.flatMap((message) =>
      message.type === "assistant" ? generatedImagesOf(message.content) : []
    )
  );

  return turns.map(({ prompt, replies }, index) => {
    const assistantParts = replies.flatMap((reply) =>
      reply.type === "assistant" ? reply.content : []
    );

    const replyStatus = index === turns.length - 1 ? status : idleStatus;

    return (
      <Fragment key={prompt.id}>
        <MessageScrollerItem
          id={targets ? promptTarget(prompt.id) : undefined}
          className="scroll-mt-6"
          messageId={prompt.id}
          scrollAnchor
        >
          <PromptTurn message={prompt} resolve={resolve} actions={actions} />
        </MessageScrollerItem>
        {assistantParts.length > 0 ||
        replies.some((reply) => reply.type !== "assistant") ||
        replyStatus.type !== "idle" ? (
          <MessageScrollerItem messageId={`${prompt.id}-reply`}>
            <ReplyTurn
              actions={actions}
              error={error}
              onRetry={index === turns.length - 1 ? onRetry : undefined}
              replies={replies}
              status={replyStatus}
            />
          </MessageScrollerItem>
        ) : null}
      </Fragment>
    );
  });
};

const QuoteSelection = ({
  container,
}: {
  container: RefObject<HTMLElement | null>;
}) => {
  const source = useDomSelectionSource(container);
  const { quote } = useComposerActions();

  return (
    <SelectionPopover source={source}>
      <SelectionPopoverToolbar aria-label="Selected text">
        <ToolbarButton
          onClick={() => {
            const text = container.current?.ownerDocument.getSelection();

            if (text && quote(text.toString())) {
              text.removeAllRanges();
            }
          }}
        >
          <Icon name="message-square" />
          Quote
        </ToolbarButton>
      </SelectionPopoverToolbar>
    </SelectionPopover>
  );
};

interface TranscriptProps {
  threadId: string;
  messages: readonly AgentMessage[];
  status: SessionStatus;
  error?: ReactNode;
  onRetry?: () => void;
}

export const Transcript = ({
  threadId,
  messages,
  status,
  error,
  onRetry,
}: TranscriptProps) => {
  const turns = turnsOf(messages);

  const questions: TableOfContentsEntry[] = turns.map(({ prompt }) => ({
    id: promptTarget(prompt.id),
    title: promptTitle(textOf(prompt)),
  }));

  const source = useEntriesSource(questions, { history: "none" });
  const content = useRef<HTMLDivElement>(null);

  return (
    <TableOfContentsRoot source={source}>
      <MessageScroller
        autoScroll
        defaultScrollPosition="last-anchor"
        scrollRestorationId={`transcript-${threadId}`}
        className="@container flex-1"
      >
        <MessageScrollerViewport aria-label="Chat transcript">
          <MessageScrollerContent
            ref={content}
            aria-busy={isResponseBusy(status) || undefined}
            className="mx-auto w-full max-w-3xl p-6"
          >
            <TranscriptTurns
              error={error}
              messages={messages}
              onRetry={onRetry}
              status={status}
            />
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <PromptOutline />
        <MessageScrollerButton />
        <QuoteSelection container={content} />
      </MessageScroller>
    </TableOfContentsRoot>
  );
};
