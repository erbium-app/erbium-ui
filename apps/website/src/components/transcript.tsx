import {
  createComposerDraft,
  useComposerActions,
  useComposerAttachments,
} from "@erbium-ui/react/composer";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { useDomSelectionSource } from "@erbium-ui/react/selection-popover";
import type {
  FileRef,
  SessionView,
  SessionItem,
  Accepted,
  Prompt,
} from "@erbium-ui/react/session";
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import { CopyButton, CopyMenuItem } from "@erbium/ui/blocks/copy-button";
import {
  LightboxTrigger,
  useLightboxTriggerContext,
} from "@erbium/ui/blocks/lightbox";
import { Matrix } from "@erbium/ui/blocks/matrix";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import {
  StreamingResponse,
  StreamingResponseContent,
  StreamingResponsePending,
} from "@erbium/ui/blocks/streaming-response";
import { TraceItem } from "@erbium/ui/blocks/trace";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Button } from "@erbium/ui/components/button";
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
import {
  Fragment,
  useRef,
  useState,
  useEffect,
  useSyncExternalStore,
} from "react";
import type { ReactElement, RefObject } from "react";

import {
  PromptOutline,
  promptTitle,
  promptTarget,
} from "@/components/prompt-outline";

export interface GeneratedImage {
  file: FileRef;
  id: string;
  alt: string;
  src: string;
  width: number;
  height: number;
}

interface TranscriptProps {
  view: SessionView;
  resolveFile: (file: FileRef) => Promise<string>;
  openSession: (id: string) => void;
  images?: readonly GeneratedImage[];
  actions?: boolean;
  targets?: boolean;
  onRetry?: () => void;
  identities?: ReadonlyMap<string, string>;
}

const promptOf = ({ command: { action } }: Accepted): Prompt | undefined => {
  if (action._tag === "Message" || action._tag === "Start") {
    return action.prompt;
  }

  if (action._tag === "Control" && action.control._tag === "Steer") {
    return action.control.prompt;
  }

  return undefined;
};

const deliveries = new Set([
  "queued",
  "steering",
  "started",
  "applied",
  "unconfirmed",
]);

export const sentDrafts = (view: SessionView) => {
  const seen = new Set<string>();

  return view.messages.flatMap((message) => {
    const prompt = promptOf(message);

    if (!prompt || prompt.text === "" || message.actor._tag !== "Person") {
      return [];
    }

    if (
      !deliveries.has(message.delivery) ||
      seen.has(message.command.id) ||
      message.delivery === "unconfirmed"
    ) {
      return [];
    }

    seen.add(message.command.id);

    return [
      createComposerDraft({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: prompt.text }] },
        ],
      }),
    ];
  });
};

const imageScope = "generated-image";

/** A generated image as a reference the composer can mention or attach. */
export const artifactReference = (image: GeneratedImage): EditorReference => ({
  id: image.file.fileId,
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
            attach(artifactReference(image));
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

const FileLink = ({
  file,
  resolveFile,
}: {
  file: FileRef;
  resolveFile: TranscriptProps["resolveFile"];
}) => {
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      if (url?.startsWith("blob:") === true) {
        URL.revokeObjectURL(url);
      }
    };
  }, [url]);

  if (failed) {
    return <span>File unavailable</span>;
  }

  if (url !== undefined) {
    return (
      <Button
        render={
          <a aria-label="Download file" download={file.fileId} href={url} />
        }
      >
        Download {file.mediaType}
      </Button>
    );
  }

  return (
    <Button
      onClick={() => {
        resolveFile(file)
          .then((src) => {
            if (!mounted.current) {
              if (src.startsWith("blob:")) {
                URL.revokeObjectURL(src);
              }

              return src;
            }

            if (
              src.startsWith("blob:") ||
              src.startsWith("https://") ||
              src.startsWith(`data:${file.mediaType},`)
            ) {
              setUrl(src);
            } else {
              setFailed(true);
            }

            return src;
          })
          .catch(() => {
            setFailed(true);
          });
      }}
    >
      Load {file.mediaType}
    </Button>
  );
};

const PromptRow = ({
  entry,
  props,
}: {
  entry: SessionView["messages"][number];
  props: TranscriptProps;
}) => {
  const { command, actor, delivery } = entry;
  const prompt = promptOf(entry);

  if (!prompt) {
    return null;
  }

  const name = props.identities?.get(actor.userId) ?? "Unknown author";

  return (
    <MessageScrollerItem
      id={props.targets === false ? undefined : promptTarget(command.id)}
      messageId={command.id}
      scrollAnchor
      className="scroll-mt-6"
    >
      <Message align="end">
        <MessageContent>
          <span>
            {actor._tag === "Agent"
              ? `Agent from ${actor.sessionId} / ${actor.turnId} · Author: ${
                  name
                }`
              : name}
          </span>
          {deliveries.has(delivery) && delivery !== "started" && (
            <span>{delivery}</span>
          )}
          <Bubble variant="muted">
            <BubbleContent className="whitespace-pre-wrap">
              {prompt.text}
            </BubbleContent>
          </Bubble>
          {[...(prompt.images ?? []), ...(prompt.files ?? [])].map((file) => (
            <FileLink
              key={file.fileId}
              file={file}
              resolveFile={props.resolveFile}
            />
          ))}
          {props.actions !== false && (
            <MessageActions aria-label="Prompt actions">
              <MessageAction
                label="Copy"
                render={<CopyButton value={prompt.text} />}
              />
            </MessageActions>
          )}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
};

const Item = ({ row, props }: { row: SessionItem; props: TranscriptProps }) => {
  const { item, kind } = row;

  if (item && item._tag !== kind) {
    return <>Unknown item</>;
  }

  const link = (file: FileRef) => (
    <FileLink file={file} resolveFile={props.resolveFile} />
  );

  if (kind === "Text") {
    return (
      <>
        <StreamingResponse row={row} view={props.view}>
          <StreamingResponseContent />
        </StreamingResponse>
        {item?._tag === "Text" && item.file && link(item.file)}
      </>
    );
  }

  if (item?._tag === "Artifact") {
    const image = props.images?.find(
      (entry) => entry.file.fileId === item.file.fileId
    );

    return image ? (
      <GeneratedImages images={[image]} openable={props.actions !== false} />
    ) : (
      link(item.file)
    );
  }

  if (kind !== "Tool" && kind !== "ReasoningSummary" && kind !== "Opaque") {
    return <>Unknown item</>;
  }

  return <TraceDetails row={row} link={link} />;
};

const TraceDetails = ({
  row,
  link,
}: {
  row: SessionItem;
  link: (file: FileRef) => ReactElement;
}) => {
  const { item } = row;

  const settled = ["completed", "failed", "stopped"].includes(row.status);

  const detail =
    settled && (item?._tag === "Tool" || item?._tag === "ReasoningSummary")
      ? item.text.slice(0, 4096)
      : "";

  const file =
    item?._tag === "Tool" ||
    item?._tag === "ReasoningSummary" ||
    item?._tag === "Opaque"
      ? item.file
      : undefined;

  return (
    <>
      {detail ? (
        <details>
          <summary>
            <TraceItem row={row} />
          </summary>
          {detail}
        </details>
      ) : (
        <TraceItem row={row} />
      )}
      {file && link(file)}
    </>
  );
};

const Child = ({
  child,
  openSession,
}: {
  child: SessionView["children"][number];
  openSession: TranscriptProps["openSession"];
}) => {
  const { childId } = child;

  const notice =
    child.notice?._tag === "ChildResult" ||
    child.notice?._tag === "ChildQuestion"
      ? child.notice
      : undefined;

  return (
    <div>
      <Button
        onClick={() => {
          openSession(childId);
        }}
      >
        {childId} {notice?.turnId}
      </Button>
      {notice?._tag === "ChildResult" && (
        <p>
          {["finished", "stopped", "failed"].includes(notice.outcome)
            ? notice.outcome
            : "Unknown outcome"}{" "}
          · {notice.summary}
        </p>
      )}
      {notice?._tag === "ChildQuestion" && (
        <p>
          {audience(notice.question)} · Open child at {notice.turnId}
        </p>
      )}
    </div>
  );
};

const audience = (question: SessionView["questions"][number]) => {
  if (question._tag === "Approval") {
    return "Person approval";
  }

  if (question._tag === "Input") {
    if (question.audience === "parent") {
      return "Parent agent input";
    }

    if (question.audience === "person") {
      return "Person input";
    }
  }

  return "Unknown question";
};

const Waiting = ({ view }: { view: SessionView }) => {
  const { waiting } = view;

  if (!waiting) {
    return null;
  }

  const { wait, wakeOnQuestion } = waiting;

  if (!["One", "Any", "All"].includes(wait._tag)) {
    return <p>Waiting for children</p>;
  }

  const ids = wait._tag === "One" ? [wait.delegationId] : wait.delegationIds;

  return (
    <p>
      {wait._tag} · {ids.join(", ")} · Wake on question:{" "}
      {String(wakeOnQuestion)}
    </p>
  );
};

const methodLabel = (method: string) => {
  switch (method) {
    case "native": {
      return "Native transfer";
    }

    case "rebuild": {
      return "Rebuilt history";
    }

    case "written": {
      return "Written summary";
    }

    default: {
      return "Unknown transfer";
    }
  }
};

const TurnStatus = ({
  view,
  live,
  text,
}: {
  view: SessionView;
  live: boolean;
  text: string;
}) => {
  if (view.end?.uncertain === true) {
    return <output>Outcome unknown · {view.end.summary}</output>;
  }

  if (view.state === "failed" || view.state === "stopped") {
    return <output>{view.end?.summary ?? view.state}</output>;
  }

  if (view.state === "working") {
    if (live) {
      return (
        <output aria-label="Working">
          <Matrix motion="radar" />
        </output>
      );
    }

    if (text !== "") {
      return null;
    }
  }

  return <StreamingResponsePending view={view} />;
};

const TurnReply = ({
  turnId,
  props,
  attemptId,
}: {
  props: TranscriptProps;
  turnId: string;
  attemptId: string;
}) => {
  const { view } = props;
  const rows = view.items.filter((row) => row.attemptId === attemptId);
  const current = view.turn?.attemptId === attemptId;
  const textRows = rows.filter((row) => row.kind === "Text");
  const last = textRows.at(-1);

  const text = textRows
    .map((row) =>
      row.item?._tag === "Text" ? row.item.text : (row.preview?.text ?? "")
    )
    .join("\n\n");

  const live = rows.some((row) => row.status === "running");

  const usage = view.usage.findLast(
    (sample) => sample.attemptId === attemptId
  )?.value;

  const retry =
    current && view.state === "finished" && view.end?.uncertain !== true
      ? props.onRetry
      : undefined;

  return (
    <MessageScrollerItem
      id={props.targets === false ? undefined : turnId}
      messageId={attemptId}
    >
      <Message>
        <MessageContent>
          {rows.map((row) => (
            <Fragment key={JSON.stringify([row.attemptId, row.itemId])}>
              <Item row={row} props={props} />
              {row.status === "incomplete" && <span>Incomplete</span>}
            </Fragment>
          ))}
          {view.nativeChildren.map((child) =>
            child.attemptId === attemptId ? (
              <p key={JSON.stringify([attemptId, child.id])}>
                Native child {child.id} · {child.summary}
              </p>
            ) : null
          )}
          {current && <TurnStatus view={view} live={live} text={text} />}
          {usage && (
            <small>
              Input {usage.inputTokens} · Output {usage.outputTokens}
            </small>
          )}
          {props.actions !== false && last && (
            <MessageActions aria-label="Reply actions" view={view} row={last}>
              <MessageAction
                label="Copy"
                disabled={text === ""}
                render={<CopyButton value={text} />}
              />
              {retry && (
                <MessageAction label="Retry" onClick={retry}>
                  <Icon name="refresh-ccw" />
                </MessageAction>
              )}
            </MessageActions>
          )}
        </MessageContent>
      </Message>
    </MessageScrollerItem>
  );
};

export const TranscriptTurns = (props: TranscriptProps) => {
  const { view } = props;
  const rendered = new Set<string>();

  const prompt = (entry: SessionView["messages"][number]) => {
    if (rendered.has(entry.command.id)) {
      return null;
    }

    rendered.add(entry.command.id);

    return <PromptRow key={entry.command.id} entry={entry} props={props} />;
  };

  return (
    <>
      {view.handoffs.map(({ source, method, omissions }, index) => (
        <p key={JSON.stringify([source, index])}>
          {source.sessionId} / {source.turnId} · {methodLabel(method)} ·{" "}
          {omissions.join(", ")}
        </p>
      ))}
      {view.turns.map((turn) => (
        <Fragment key={turn.id}>
          {view.messages.map((entry) => {
            const { command } = entry;

            return command.id === turn.commandId ||
              (command.action._tag === "Control" &&
                command.action.turnId === turn.id)
              ? prompt(entry)
              : null;
          })}
          <TurnReply
            turnId={turn.id}
            props={props}
            attemptId={turn.attemptId}
          />
          {view.children.map((child) =>
            child.parentTurnId === turn.id ? (
              <Child
                key={child.delegationId}
                child={child}
                openSession={props.openSession}
              />
            ) : null
          )}
        </Fragment>
      ))}
      {view.messages.map((entry) =>
        entry.delivery === "queued" ? prompt(entry) : null
      )}
      <Waiting view={view} />
    </>
  );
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

export const Transcript = (props: TranscriptProps) => {
  const { view } = props;

  const questions: TableOfContentsEntry[] = view.messages.flatMap((message) => {
    const prompt = promptOf(message);

    return prompt
      ? [
          {
            id: promptTarget(message.command.id),
            title: promptTitle(prompt.text),
          },
        ]
      : [];
  });

  const source = useEntriesSource(questions, { history: "none" });
  const content = useRef<HTMLDivElement>(null);

  return (
    <TableOfContentsRoot source={source}>
      <MessageScroller
        autoScroll
        defaultScrollPosition="last-anchor"
        scrollRestorationId={`transcript-${view.sessionId}`}
        className="@container flex-1"
      >
        <MessageScrollerViewport aria-label="Chat transcript">
          <MessageScrollerContent
            ref={content}
            aria-busy={isResponseBusy(view) || undefined}
            className="mx-auto w-full max-w-3xl p-6"
          >
            <TranscriptTurns {...props} />{" "}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <PromptOutline />
        <MessageScrollerButton />
        <QuoteSelection container={content} />
      </MessageScroller>
    </TableOfContentsRoot>
  );
};
