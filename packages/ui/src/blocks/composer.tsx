import {
  Composer as Primitive,
  useComposerRootSession,
  useComposerSubmission,
  useComposerResolver,
  useComposerSuggestions,
  useComposerAttachments,
} from "@erbium-ui/react/composer";
import type { ComposerRootProps } from "@erbium-ui/react/composer";
import { createTaskItem } from "@erbium-ui/react/editor/presets/block";
import { createContext, use, useEffect, useMemo, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "#components/button";
import { Checkbox } from "#components/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "#components/input-group";
import { EditorContent } from "#editor/editor";
import { editorReferenceView } from "#editor/editor-reference";
import { EditorSuggestionMenu } from "#editor/editor-suggestion-menu";
import { cn } from "#lib/utils";

import { BorderBeam } from "./border-beam";
import { ComposerQueue } from "./composer-queue";
import { ComposerRequests } from "./composer-requests";
import { ComposerStash } from "./composer-stash";
import { ComposerStop, ComposerSubmit } from "./composer-submit";
import { ComposerTools } from "./composer-tools";
import { DropzoneOverlay } from "./dropzone";
import { ReferencePreview } from "./reference-preview";
import type {
  ReferencePreviewResolver,
  ReferenceViewers,
} from "./reference-preview";

const taskItem = createTaskItem(Checkbox);

/*
 * Whether the composer has played its first beam. It belongs to the root, so a frame that moves,
 * such as into a lightbox and back, does not play it again.
 */
interface Intro {
  played: () => boolean;
  markPlayed: () => void;
}

const IntroContext = createContext<Intro | null>(null);

const createIntro = (): Intro => {
  let played = false;

  return {
    markPlayed: () => {
      played = true;
    },
    played: () => played,
  };
};

const Preview = ({
  resolve,
  viewers,
  children,
}: {
  resolve?: ReferencePreviewResolver;
  viewers?: ReferenceViewers;
  children: ReactNode;
}) => (
  <ReferencePreview resolve={useComposerResolver(resolve)} viewers={viewers}>
    {children}
  </ReferencePreview>
);

const Root = <Data = undefined, Intent = "send", Result = unknown>({
  resolve,
  viewers,
  attachments,
  children,
  ...props
}: ComposerRootProps<Data, Intent, Result> & {
  resolve?: ReferencePreviewResolver;
  /** Viewers for attached files that are not images, by media type, such as `application/pdf`. */
  viewers?: ReferenceViewers;
}) => {
  const intro = useMemo(() => createIntro(), []);

  return (
    <Primitive.Root
      {...props}
      taskItem={taskItem}
      referenceView={editorReferenceView}
      attachments={
        attachments && {
          ...attachments,
          // No box of its own, so the root's className lays out everything it holds, which can
          // be a whole chat with the composer docked below it or moved into a lightbox.
          render: attachments.render ?? (
            <div data-slot="dropzone" className="group/dropzone contents" />
          ),
        }
      }
    >
      <IntroContext value={intro}>
        <Preview resolve={resolve} viewers={viewers}>
          {children}
        </Preview>
      </IntroContext>
    </Primitive.Root>
  );
};

const Frame = ({ className, ...props }: ComponentProps<typeof InputGroup>) => (
  <InputGroup
    data-slot="composer-frame"
    className={cn(
      // An unanswered question marks its own choices, not the whole composer.
      "flex-col has-data-[slot=composer-request]:has-[[data-slot][aria-invalid=true]]:[--surface-rim:var(--surface-edge)]",
      className
    )}
    {...props}
  />
);

/*
 * The text field, with its `@` and `/` menu: wherever the input renders, typing a trigger offers
 * the draft's attachments, the host's `context` and the plugins' commands.
 */
const Input = ({
  className,
  placeholder,
  suggestionsLabel = "Suggestions",
  ...props
}: ComponentProps<typeof EditorContent> & {
  placeholder?: string;
  /** The accessible name of the suggestion list. */
  suggestionsLabel?: string;
}) => (
  <>
    <EditorContent
      className={cn(
        "relative max-h-48 min-h-16 w-full overflow-y-auto px-3 py-2 [&_.tiptap]:min-h-12 [&_.tiptap:focus-visible]:ring-0",
        className
      )}
      data-placeholder={placeholder}
      {...props}
    />
    <EditorSuggestionMenu
      {...useComposerSuggestions()}
      label={suggestionsLabel}
    />
  </>
);

const Toolbar = ({
  children,
  ...props
}: ComponentProps<typeof InputGroupAddon>) => (
  <InputGroupAddon align="block-end" {...props}>
    {children ?? (
      <>
        <ComposerTools />
        <ComposerStop />
        <ComposerSubmit />
      </>
    )}
  </InputGroupAddon>
);

const statusLabels = {
  sending: "Sending",
  replying: "Replying",
  asking: "Waiting for your answer",
};

/** Says to a screen reader what the chat is doing. Pass `activity` to say it more precisely. */
const Status = ({
  activity,
  labels,
}: {
  activity?: string;
  labels?: Partial<typeof statusLabels>;
}) => {
  const state = useComposerSubmission();
  const phase = useComposerRootSession()?.phase;
  const text = { ...statusLabels, ...labels };
  let current: string | undefined;

  if (state.kind === "submitting") {
    current = text.sending;
  } else if (phase === "submitted" || phase === "streaming") {
    current = text.replying;
  } else if (phase === "asking") {
    current = text.asking;
  }

  return (
    <output className="sr-only">
      {state.kind === "submitting" ? current : (activity ?? current)}
    </output>
  );
};

const ComposerError = () => {
  const state = useComposerSubmission();

  return state.kind === "rejected" || state.kind === "uncertain" ? (
    <p role="alert" className="w-full px-3 text-caption text-error">
      {state.kind === "rejected"
        ? state.reason
        : "Send unconfirmed. Check the conversation."}
    </p>
  ) : null;
};

const FileErrors = () => {
  const { rejected } = useComposerAttachments();

  return (
    <output className="block text-metadata text-error empty:hidden">
      {rejected.length > 0 &&
        `Not added: ${rejected.map(({ file }) => file.name).join(", ")}`}
    </output>
  );
};

/** Offers the text of a long paste that became a file, while the file is in the draft. */
const PastedText = ({
  children = "Pasted as a file.",
  action = "Paste as text",
}: {
  children?: ReactNode;
  /** The label of the button that puts the text in the draft instead. */
  action?: string;
}) => {
  const { pasted } = useComposerAttachments();

  return (
    <output className="flex items-center gap-related text-metadata text-muted-foreground empty:hidden">
      {pasted && (
        <>
          {children}
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              pasted.insertText();
            }}
          >
            {action}
          </Button>
        </>
      )}
    </output>
  );
};

const Beam = ({
  active = false,
  entrance = true,
}: {
  active?: boolean;
  /** Sweep once as the composer mounts. Turn it off where mounting is nothing new. */
  entrance?: boolean;
}) => {
  const state = useComposerSubmission();
  const intro = use(IntroContext);

  const [initial, setInitial] = useState(
    () => entrance && !active && intro?.played() !== true
  );

  useEffect(() => {
    intro?.markPlayed();
  }, [intro]);

  if (initial && (active || state.kind !== "idle")) {
    setInitial(false);
  }

  if (state.kind === "submitting") {
    return <BorderBeam key={state.operationId} />;
  }

  if (active) {
    return <BorderBeam effect="orbit" playback="loop" />;
  }

  return initial ? <BorderBeam /> : null;
};

const Attach = ({
  children = "Attach",
  ...props
}: ComponentProps<typeof Primitive.Attach>) => (
  <Primitive.Attach render={<InputGroupButton />} {...props}>
    {children}
  </Primitive.Attach>
);

const Composer = {
  Root,
  Frame,
  Input,
  Toolbar,
  Status,
  Beam,
  FileErrors,
  PastedText,
  Attach,
  Tools: ComposerTools,
  Queue: ComposerQueue,
  Requests: ComposerRequests,
  Stash: ComposerStash,
  Submit: ComposerSubmit,
  Stop: ComposerStop,
  Error: ComposerError,
  DropOverlay: DropzoneOverlay,
};

export { Composer };
