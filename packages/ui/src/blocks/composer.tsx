import {
  Composer as Primitive,
  useComposerSubmission,
  useComposerResolver,
  useComposerSuggestions,
  useComposerAttachments,
  useComposerScopeKey,
} from "@erbium-ui/react/composer";
import type { ComposerRootProps } from "@erbium-ui/react/composer";
import { createTaskItem } from "@erbium-ui/react/editor/presets/block";
import { editorReferenceKey } from "@erbium-ui/react/editor/reference";
import { createContext, use, useEffect, useMemo, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { AttachmentGroup } from "#components/attachment";
import { Checkbox } from "#components/checkbox";
import { Icon } from "#components/icon";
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
import { DropzoneOverlay, UploadAttachment } from "./dropzone";
import { useLightboxCompanionPlace } from "./lightbox";
import {
  ReferenceAttachment,
  ReferencePreview,
  ReferenceViewerTrigger,
} from "./reference-preview";
import type { ReferencePreviewResolver } from "./reference-preview";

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
  children,
}: {
  resolve?: ReferencePreviewResolver;
  children: ReactNode;
}) => (
  <ReferencePreview resolve={useComposerResolver(resolve)}>
    {children}
  </ReferencePreview>
);

const Root = <Data, Intent, Result>({
  resolve,
  attachments,
  children,
  ...props
}: ComposerRootProps<Data, Intent, Result> & {
  resolve?: ReferencePreviewResolver;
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
        <Preview resolve={resolve}>{children}</Preview>
      </IntroContext>
    </Primitive.Root>
  );
};

const Frame = ({ className, ...props }: ComponentProps<typeof InputGroup>) => (
  <InputGroup
    data-slot="composer-frame"
    className={cn("flex-col", className)}
    {...props}
  />
);

const Input = ({
  className,
  placeholder,
  ...props
}: ComponentProps<typeof EditorContent> & { placeholder?: string }) => (
  <EditorContent
    className={cn(
      "relative max-h-48 min-h-16 w-full overflow-y-auto px-3 py-2 [&_.tiptap]:min-h-12 [&_.tiptap:focus-visible]:ring-0",
      className
    )}
    data-placeholder={placeholder}
    {...props}
  />
);

const Toolbar = (props: ComponentProps<typeof InputGroupAddon>) => (
  <InputGroupAddon align="block-end" {...props} />
);

const Submit = ({
  children,
  label = "Send",
  className,
}: {
  children?: ReactNode;
  label?: string;
  className?: string;
}) => (
  <Primitive.Submit
    aria-label={label}
    render={
      <InputGroupButton
        size="icon-sm"
        variant="default"
        className={cn("ms-auto", className)}
      />
    }
  >
    {children ?? <Icon name="send" />}
  </Primitive.Submit>
);

const Status = ({ activity }: { activity?: string }) => {
  const state = useComposerSubmission();

  return (
    <output className="sr-only">
      {state.kind === "submitting" ? "Sending" : activity}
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

const Beam = ({ active = false }: { active?: boolean }) => {
  const state = useComposerSubmission();
  const intro = use(IntroContext);

  const [initial, setInitial] = useState(
    () => !active && intro?.played() !== true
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

const Suggestions = ({
  label = "Suggestions",
  children,
}: Partial<
  Pick<ComponentProps<typeof EditorSuggestionMenu>, "label" | "children">
>) => (
  <EditorSuggestionMenu {...useComposerSuggestions()} label={label}>
    {children}
  </EditorSuggestionMenu>
);

const Attach = ({
  children = "Attach",
  ...props
}: ComponentProps<typeof Primitive.Attach>) => (
  <Primitive.Attach render={<InputGroupButton />} {...props}>
    {children}
  </Primitive.Attach>
);

/* Uploaded images show as tiles and other files as cards, the same height, so one strip holds
   both. The host's references, such as an image earlier in the chat, show as tiles drawn from
   the resolver. A finished image opens in the lightbox the mentions share, so the viewer steps
   through both. */
const Attachments = ({ label = "Attachments" }: { label?: string }) => {
  const { attachments, uploads, remove, disabled } = useComposerAttachments();
  const scopeKey = useComposerScopeKey();
  // Under the open image, in a lightbox companion's slot, a tile opens nothing more.
  const underOpenImage = useLightboxCompanionPlace() === "slot";

  return attachments.length > 0 ? (
    <div className="w-full min-w-0 px-3 pt-2 contain-[inline-size]">
      <AttachmentGroup aria-label={label}>
        {attachments.map((reference) => {
          const onRemove = () => {
            remove(reference);
          };

          return uploads && reference.scope === scopeKey ? (
            <UploadAttachment
              key={editorReferenceKey(reference)}
              store={uploads}
              id={reference.id}
              imageLayout="tile"
              trigger={
                underOpenImage ? undefined : (
                  <ReferenceViewerTrigger reference={reference} />
                )
              }
              disabled={disabled}
              size="sm"
              className="max-w-48"
              onRemove={onRemove}
            />
          ) : (
            <ReferenceAttachment
              key={editorReferenceKey(reference)}
              reference={reference}
              disabled={disabled}
              size="sm"
              onRemove={onRemove}
            />
          );
        })}
      </AttachmentGroup>
    </div>
  ) : null;
};

const Composer = {
  Root,
  Frame,
  Input,
  Toolbar,
  Submit,
  Status,
  Beam,
  FileErrors,
  Suggestions,
  Attach,
  Attachments,
  Error: ComposerError,
  DropOverlay: DropzoneOverlay,
};

export { Composer };
