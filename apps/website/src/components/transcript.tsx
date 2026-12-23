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
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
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
import { StreamingResponse } from "@erbium/ui/blocks/streaming-response";
import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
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
import type { TraceStatus } from "@erbium/ui/blocks/trace";
import { AttachmentGroup } from "@erbium/ui/components/attachment";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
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
import { Schema } from "effect";
import { Fragment, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import { ReadFileInput } from "@/chat/tools";
import type {
  AgentMessage,
  GeneratedImage as GeneratedImageSchema,
} from "@/chat/tools";
import { promptScope } from "@/components/composer";
import {
  PromptOutline,
  promptTarget,
  promptTitle,
} from "@/components/prompt-outline";

type Part = AgentMessage["parts"][number];

/** An image the agent generated, as its tool returns it. */
export type GeneratedImage = typeof GeneratedImageSchema.Type;

type ThinkingPart = Extract<Part, { type: "thinking" }>;

type ToolCallPart = Extract<Part, { type: "tool-call" }>;

type ToolResultPart = Extract<Part, { type: "tool-result" }>;

/** A file part of a message: one of TanStack AI's media parts, which carry a source. */
type MediaPart = Extract<Part, { source: unknown }>;

const isMediaPart = (part: Part): part is MediaPart => "source" in part;

// Where an image part can be shown from: inline bytes as a data URL, or its URL.
const sourceUrl = ({ source }: MediaPart) => {
  if (source.type === "data") {
    return `data:${source.mimeType};base64,${source.value}`;
  }

  return source.type === "url" ? source.value : undefined;
};

// Base64 for one byte more than a preview holds, which tells it is cut, in groups of four.
const previewLength = Math.ceil((TEXT_PREVIEW_BYTES + 1) / 3) * 4;

const decodeText = ({ source }: MediaPart) => {
  if (source.type !== "data") {
    return null;
  }

  try {
    const bytes = Uint8Array.from(
      atob(source.value.slice(0, previewLength)),
      (character) => character.codePointAt(0) ?? 0
    );

    return readTextPreview(source.mimeType, bytes);
  } catch {
    // Bytes that are not Base64 have no quick look.
    return null;
  }
};

// A source never changes, and every mention and card of a file asks for its text again.
const sourceTexts = new WeakMap<MediaPart["source"], string | null>();

/** The text of an inline text file, for its quick look. */
const sourceText = (part: MediaPart) => {
  const known = sourceTexts.get(part.source);

  if (known !== undefined) {
    return known;
  }

  const text = decodeText(part);
  sourceTexts.set(part.source, text);

  return text;
};

/*
 * Resolves the references of one prompt: its uploads from its own parts, by id, and the chat's
 * images from `chat`. Each prompt resolves its own, so an upload of the next draft never stands in
 * for one already sent.
 */
const promptResolver = (
  message: AgentMessage,
  chat: ReferencePreviewResolver
): ReferencePreviewResolver => {
  const media = new Map(
    message.parts.flatMap((part) =>
      isMediaPart(part) && part.id !== undefined ? [[part.id, part]] : []
    )
  );

  return (reference) => {
    const part =
      reference.scope === promptScope ? media.get(reference.id) : undefined;

    if (!part) {
      return reference.scope === promptScope
        ? { status: "unavailable" }
        : chat(reference);
    }

    const url = sourceUrl(part);
    const src = part.type === "image" ? url : undefined;

    return src === undefined
      ? {
          status: "ready",
          source: part.source.mimeType,
          text: sourceText(part) ?? undefined,
          file:
            url === undefined
              ? undefined
              : { src: url, type: part.source.mimeType ?? "" },
        }
      : {
          status: "ready",
          source: "Sent with this prompt",
          thumbnail: src,
          image: { src, alt: reference.label },
        };
  };
};

/** The drafts of a chat's prompts, oldest first, for the composer to recall. */
export const sentDrafts = (messages: readonly AgentMessage[]) =>
  messages.flatMap((message) => {
    const stored: unknown = message.metadata?.draft;

    return message.role === "user" ? (readComposerDraft(stored) ?? []) : [];
  });

/** The draft a prompt was sent from, projected to text and references, when it carries one. */
const sentDraftOf = (message: AgentMessage) => {
  const stored: unknown = message.metadata?.draft;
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
        text: part.type === "text" ? part.text : "",
        reference:
          part.type === "reference" ? entries.get(part.key) : undefined,
      })),
    };
  } catch {
    // A draft that cannot be projected shows as its text.
    return null;
  }
};

/*
 * A prompt, on the reader's side of the transcript. Sent from the composer, its attachments sit
 * above the bubble and its references run in the text, as they did in the draft: images open in
 * one lightbox for the prompt, other files are named.
 */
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
  const sent = sentDraftOf(message);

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
              ? sent.pieces.map(({ key, text: piece, reference }) =>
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
const replyTextOf = (parts: readonly Part[]) =>
  parts
    .flatMap((part) =>
      part.type === "text" && part.content.trim() !== "" ? [part.content] : []
    )
    .join("\n\n");

/**
 * What a reply can do. The row holds its place from the first token and shows when the run is
 * over, finished, stopped or failed, so nothing moves when it does. Copy needs an answer to copy.
 */
const ReplyActions = ({
  text,
  status,
  onRetry,
}: {
  text: string;
  status: ResponseStatus;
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
  // Open while the agent thinks, unless the reader closes it; then it stays as they left it.
  const [open, setOpen] = useState<boolean>();

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>
        <TraceLine status={running ? "streaming" : "complete"}>
          {running ? (
            <TraceIcon>
              <Matrix motion="spiral" />
            </TraceIcon>
          ) : null}
          <TraceTitle>{running ? "Thinking" : "Thought"}</TraceTitle>
        </TraceLine>
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="whitespace-pre-wrap">
        {part.content}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

interface ToolView {
  /** The motion shown while the call runs. */
  motion: MatrixMotionName;
  title: string;
  description?: string;
  output?: ReactNode;
}

/*
 * TanStack AI 1.11 types a tool call's output from its definition but not its input:
 * `InferToolInput` reads `AI.toolSchema`'s result as plain JSON Schema. Read the input with the
 * definition's own schema until it does.
 */
const isReadFileInput = Schema.is(ReadFileInput);

/** How an image generation reads: what it is doing, and how many images it made. */
const describeGeneration = (
  call: ToolCallPart,
  running: boolean,
  failed: boolean
): ToolView => {
  const images =
    call.state === "complete" && call.name === "generate_image"
      ? call.output?.images
      : undefined;

  let title = "Generated images";

  if (running) {
    title = "Generating images";
  } else if (failed) {
    title = "Couldn't generate images";
  }

  return {
    description:
      images === undefined ? undefined : `${String(images.length)} images`,
    motion: "bloom",
    title,
  };
};

/** How a call to one of the agent's tools reads in the transcript. */
const describeTool = (
  call: ToolCallPart,
  running: boolean,
  failed: boolean
): ToolView => {
  // A call holds its tool's output once it completes; a failed call holds the error instead.
  const done = call.state === "complete";

  if (call.name === "list_files") {
    const paths = done ? call.output?.paths : undefined;

    return {
      description:
        paths === undefined ? undefined : `${String(paths.length)} files`,
      output:
        paths === undefined ? undefined : (
          <CodeBlock code={paths.join("\n")} language="text" />
        ),
      motion: "radar",
      title: running ? "Listing files" : "Listed files",
    };
  }

  if (call.name === "generate_image") {
    return describeGeneration(call, running, failed);
  }

  const path = isReadFileInput(call.input) ? call.input.path : "a file";
  const content = done ? call.output?.content : undefined;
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

const ToolStep = ({
  call,
  result,
  live,
}: {
  call: ToolCallPart;
  result?: ToolResultPart;
  live: boolean;
}) => {
  const failed = call.state === "error";
  const running = live && !failed && call.state !== "complete";
  const view = describeTool(call, running, failed);

  // A stopped run leaves its unfinished calls in their last state, so they settle with it.
  const status: TraceStatus = live || failed ? call.state : "complete";

  const line = (
    <TraceLine status={status}>
      {running ? (
        <TraceIcon>
          <Matrix
            motion={call.state === "awaiting-input" ? "bubble" : view.motion}
          />
        </TraceIcon>
      ) : null}
      <TraceTitle>{view.title}</TraceTitle>
      {view.description === undefined ? null : (
        <TraceDescription>{view.description}</TraceDescription>
      )}
    </TraceLine>
  );

  // The result part carries a failed call's error as text.
  const detail = failed ? result?.error : view.output;

  // Always a collapsible, so the row stays mounted and its title can slide when it settles.
  return (
    <TraceCollapsible disabled={detail === undefined}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>{detail}</TraceCollapsibleContent>
    </TraceCollapsible>
  );
};

/** The images of a finished generation, or none for any other part. */
const imagesOf = (part: Part): readonly GeneratedImage[] => {
  if (part.type !== "tool-call" || part.state !== "complete") {
    return [];
  }

  return part.name === "generate_image" ? (part.output?.images ?? []) : [];
};

/** Every image the agent generated in these parts, in the order it made them. */
export const generatedImagesOf = (parts: readonly Part[]) =>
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

// Whether the browser has a share sheet. The server renders without one.
const subscribeToNothing = () => () => {
  // The answer never changes.
};

const useCanShare = () =>
  useSyncExternalStore(
    subscribeToNothing,
    () => "share" in navigator,
    () => false
  );

/*
 * Shares the image itself where the browser can share files, and otherwise this page. Closing
 * the share sheet is not a failure.
 */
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

// The page's address, read on click, as the sidebar's Copy link does.
// oxlint-disable-next-line eslint/require-await -- the address is ready at once; only the signature is async.
const pageAddress = async () => location.href;

/** The picture inside a lightbox trigger, which the image grows out of and shrinks back into. */
const TriggerImage = ({
  children,
}: {
  children: (ref?: React.Ref<HTMLImageElement>) => ReactElement;
}) => {
  const trigger = useLightboxTriggerContext();

  return children(trigger?.imageRef);
};

/** What right-click or a long press offers on a generated image. */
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
        {/* Without a share sheet, sharing is copying the address. */}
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

/*
 * A step's generated images, under its trace. Each opens in the chat's lightbox, which grows it
 * out of the thumbnail and shrinks it back, and offers its actions on right-click. Where the chat
 * is only shown, they are pictures.
 */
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
  part: ThinkingPart | ToolCallPart;
}

/**
 * A run of steps or one answer. Keys come from each part's place in the reply, which only grows
 * at the end, or from a tool call's id.
 */
type Segment =
  | { key: string; kind: "steps"; steps: Step[] }
  | { key: string; kind: "text"; content: string };

/** Consecutive thinking and tool calls share one trace; text between them breaks it. */
const segmentsOf = (parts: readonly Part[]) => {
  const segments: Segment[] = [];

  for (const [position, part] of parts.entries()) {
    const last = segments.at(-1);

    if (part.type === "text") {
      if (part.content.trim() !== "") {
        segments.push({
          content: part.content,
          key: `text-${String(position)}`,
          kind: "text",
        });
      }
    } else if (part.type === "thinking" || part.type === "tool-call") {
      const step = {
        key:
          part.type === "tool-call" ? part.id : `thinking-${String(position)}`,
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

/**
 * The agent's reply: its thinking and tool calls as a trace, and its answer as Markdown, in the
 * order they arrived. A step shows as running only while the reply is.
 */
const ReplyTurn = ({
  parts,
  status = "ready",
  error,
  actions = true,
  onRetry,
}: {
  parts: readonly Part[];
  status?: ResponseStatus;
  error?: ReactNode;
  /** Offer copy, and retry when `onRetry` is given. */
  actions?: boolean;
  onRetry?: (() => void) | undefined;
}) => {
  const live = status === "submitted" || status === "streaming";
  const segments = segmentsOf(parts);

  const results = new Map(
    parts.flatMap((part) =>
      part.type === "tool-result" ? [[part.toolCallId, part] as const] : []
    )
  );

  const last = segments.at(-1);
  const lastPart = parts.at(-1);

  const isOver = ({ part }: Step) =>
    part.type === "thinking"
      ? part !== lastPart
      : part.state === "complete" || part.state === "error";

  // Nothing is under way: no part has arrived, or every step is over and the next has not come.
  const waiting =
    live &&
    (last === undefined || (last.kind === "steps" && last.steps.every(isOver)));

  return (
    <Message>
      <MessageContent>
        <MessageGroup className="gap-group">
          {segments.map((segment) => {
            if (segment.kind === "text") {
              return (
                <StreamingResponse
                  key={segment.key}
                  text={segment.content}
                  status={segment === last ? status : "ready"}
                />
              );
            }

            return (
              <Fragment key={segment.key}>
                <Trace>
                  {segment.steps.map(({ key, part }) =>
                    part.type === "thinking" ? (
                      <ThinkingStep
                        key={key}
                        part={part}
                        running={live && part === lastPart}
                      />
                    ) : (
                      <ToolStep
                        key={key}
                        call={part}
                        result={results.get(part.id)}
                        live={live}
                      />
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
          {waiting ? <StreamingResponse status="submitted" /> : null}
          {status === "error" ? (
            <StreamingResponse status="error" error={error} />
          ) : null}
        </MessageGroup>
        {actions ? (
          <ReplyActions
            text={replyTextOf(parts)}
            status={status}
            onRetry={onRetry}
          />
        ) : null}
      </MessageContent>
    </Message>
  );
};

/** A prompt and the agent's messages that answer it: one run can add several. */
interface Turn {
  prompt: AgentMessage;
  replies: AgentMessage[];
}

const turnsOf = (messages: readonly AgentMessage[]) => {
  const turns: Turn[] = [];

  for (const message of messages) {
    if (message.role === "user") {
      turns.push({ prompt: message, replies: [] });
    } else if (message.role === "assistant") {
      turns.at(-1)?.replies.push(message);
    }
  }

  return turns;
};

const textOf = (message: AgentMessage) =>
  message.parts
    .flatMap((part) => (part.type === "text" ? [part.content] : []))
    .join("");

interface TranscriptTurnsProps {
  /** The chat's messages, as `useChat` gives them. */
  messages: readonly AgentMessage[];
  /** The chat's status, as `useChat` gives it. It belongs to the last reply. */
  status: ResponseStatus;
  error?: ReactNode;
  /**
   * Gives each prompt the id the outline links to. Turn it off where the chat may also be open
   * on the page, such as in a preview, so no id repeats.
   */
  targets?: boolean;
  /** Copy on every prompt and reply. Off where the chat is only shown, such as in a preview. */
  actions?: boolean;
  /** Runs the last reply again. Only the last reply can be retried. */
  onRetry?: () => void;
}

/**
 * Each prompt and its reply as rows of a `MessageScrollerContent`. Prompts are scroll anchors, so
 * a new turn starts near the top of the viewport.
 */
export const TranscriptTurns = ({
  messages,
  status,
  error,
  targets = true,
  actions = true,
  onRetry,
}: TranscriptTurnsProps) => {
  const turns = turnsOf(messages);

  // The chat's images, which a prompt may reference.
  const resolve = resolveImages(
    messages.flatMap((message) =>
      message.role === "assistant" ? generatedImagesOf(message.parts) : []
    )
  );

  return turns.map(({ prompt, replies }, index) => {
    const parts = replies.flatMap((reply) => reply.parts);

    // Earlier replies are done.
    const replyStatus = index === turns.length - 1 ? status : "ready";

    return (
      <Fragment key={prompt.id}>
        {/* Prompts anchor a new turn near the top, with the reply growing below. */}
        <MessageScrollerItem
          id={targets ? promptTarget(prompt.id) : undefined}
          className="scroll-mt-6"
          messageId={prompt.id}
          scrollAnchor
        >
          <PromptTurn message={prompt} resolve={resolve} actions={actions} />
        </MessageScrollerItem>
        {/*
         * Keyed by its prompt, so the waiting row and the reply that replaces it are
         * one row, however many messages the run adds.
         */}
        {parts.length > 0 || replyStatus !== "ready" ? (
          <MessageScrollerItem messageId={`${prompt.id}-reply`}>
            <ReplyTurn
              parts={parts}
              status={replyStatus}
              error={error}
              actions={actions}
              onRetry={index === turns.length - 1 ? onRetry : undefined}
            />
          </MessageScrollerItem>
        ) : null}
      </Fragment>
    );
  });
};

/*
 * Quoting from the chat: selecting text in a prompt or reply offers Quote, which puts it in the
 * composer as a blockquote, with the caret below it.
 */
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
  /** The chat's id, which keeps the reader's place in it apart from other chats'. */
  threadId: string;
  /** The chat's messages, as `useChat` gives them. */
  messages: readonly AgentMessage[];
  /** The chat's status, as `useChat` gives it. It belongs to the last reply. */
  status: ResponseStatus;
  error?: ReactNode;
  /** Runs the last reply again. */
  onRetry?: () => void;
}

/**
 * The scrolling conversation: each prompt and its reply, with an outline of the questions on its
 * start edge. A chat opens at its last prompt, or where the reader left it when they come back.
 * A new prompt starts near the top; once its reply fills the view, the view follows it while the
 * reader stays at the end. A reader who has scrolled away is never pulled back.
 */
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

  // Moving around a chat is not navigation, so it adds nothing to the browser's history.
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
          {/* Busy while a reply streams, so the log announces the finished row, not each token. */}
          <MessageScrollerContent
            ref={content}
            aria-busy={isResponseBusy(status) || undefined}
            className="mx-auto w-full max-w-3xl p-6"
          >
            <TranscriptTurns
              messages={messages}
              status={status}
              error={error}
              onRetry={onRetry}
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
