import { useAttachments } from "@erbium-ui/react/attachment-manager";
import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import {
  Composer as Primitive,
  useComposerActions,
  useComposerCanSubmit,
  useComposerScopeKey,
  useComposerSubmission,
} from "@erbium-ui/react/composer";
import type { ComposerRootProps } from "@erbium-ui/react/composer";
import { Dropzone as Intake } from "@erbium-ui/react/dropzone";
import type { FileRules, DropzoneRootProps } from "@erbium-ui/react/dropzone";
import { runEditorCommand } from "@erbium-ui/react/editor";
import { createTaskItem } from "@erbium-ui/react/editor/presets/block";
import {
  detachEditorReference,
  editorReferenceKey,
  readEditorAttachments,
} from "@erbium-ui/react/editor/reference";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ComponentProps, ReactNode } from "react";

import {
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTrigger,
} from "#components/attachment";
import { Checkbox } from "#components/checkbox";
import { Icon } from "#components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "#components/input-group";
import { EditorContent, useEditorInstance } from "#editor/editor";
import { useEditorDropzone } from "#editor/editor-dropzone";
import { createEditorReferenceExtensions } from "#editor/editor-reference";
import { EditorSuggestionMenu } from "#editor/editor-suggestion-menu";
import { cn } from "#lib/utils";

import { BorderBeam } from "./border-beam";
import {
  References,
  ComposerReferences,
  useComposerReferences,
  withReferences,
  referenceScope,
} from "./composer-references";
import { Dropzone, DropzoneOverlay, UploadAttachment } from "./dropzone";
import {
  ReferencePreview,
  ReferencePreviewImage,
  ReferencePreviewTrigger,
} from "./reference-preview";
import type {
  ReferencePreviewResolver,
  ReferencePreviewItem,
} from "./reference-preview";

interface Files {
  context?: readonly ReferencePreviewItem[];
  resolve?: ReferencePreviewResolver;
  attachments: AttachmentManager;
  rules?: FileRules;
  target?: DropzoneRootProps["target"];
}

const FileZone = ({
  children,
  attachments,
  rules,
  target,
  attach,
  disabled,
}: Files & {
  children: ReactNode;
  attach: ReturnType<typeof useEditorDropzone>["attach"];
  disabled?: boolean;
}) => {
  const editor = useEditorInstance();
  useEffect(() => {
    if (editor) {
      attachments.sync(readEditorAttachments(editor.state.doc));
    }
  }, [editor, attachments]);

  return (
    <Dropzone
      {...rules}
      disabled={disabled === true || !editor}
      target={target}
      onFiles={(files, details) => {
        attach(editor, files, details);
      }}
    >
      {children}
    </Dropzone>
  );
};

const unavailable: ReferencePreviewResolver = () => ({ status: "unavailable" });
const defaultRules: FileRules = {};
const taskItem = createTaskItem(Checkbox);

const FileDraft = <Data, Intent>({
  attachments,
  context,
  resolve,
  rules = defaultRules,
  target,
  children,
  blocked = false,
  onClear,
  onDocumentChange,
  preset,
  ...props
}: ComposerRootProps<Data, Intent> & Files) => {
  const intake = useEditorDropzone(attachments, rules);

  const waiting = useSyncExternalStore(
    attachments.subscribe,
    () => attachments.blockers().length > 0,
    () => false
  );

  return (
    <ComposerReferences
      manager={attachments}
      context={context}
      resolve={resolve}
    >
      <Primitive.Root
        {...props}
        blocked={blocked || waiting}
        preset={{
          ...preset,
          clipboard: { ...preset?.clipboard, ...intake.clipboard },
        }}
        onDocumentChange={(doc, details) => {
          intake.onDocumentChange(doc);
          onDocumentChange?.(doc, details);
        }}
        onClear={() => {
          attachments.clear();
          onClear?.();
        }}
      >
        <FileZone
          attachments={attachments}
          rules={rules}
          target={target}
          attach={intake.attach}
          disabled={props.readOnly}
        >
          {children}
        </FileZone>
        <output className="block text-metadata text-error empty:hidden">
          {intake.rejected.length > 0 &&
            `Not added: ${intake.rejected.join(", ")}`}
        </output>
      </Primitive.Root>
    </ComposerReferences>
  );
};

const Root = <Data, Intent>({
  attachments,
  context,
  resolve,
  rules,
  target,
  ...props
}: ComposerRootProps<Data, Intent> & Partial<Files>) => {
  const preset = { ...props.preset, taskItem };

  if (attachments || context) {
    preset.extensions = [
      ...createEditorReferenceExtensions(),
      ...(preset.extensions ?? []),
    ];
  }

  const draft = { ...props, preset };

  if (attachments) {
    return (
      <FileDraft
        {...draft}
        key={props.scopeKey}
        context={context}
        resolve={resolve}
        attachments={attachments}
        rules={rules}
        target={target}
      />
    );
  }

  const editor = <Primitive.Root {...draft} />;

  return context ? (
    <References value={context}>
      <ReferencePreview resolve={resolve ?? unavailable}>
        {editor}
      </ReferencePreview>
    </References>
  ) : (
    editor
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
}) => {
  const { submit } = useComposerActions();
  const ready = useComposerCanSubmit();

  return (
    <InputGroupButton
      size="icon-sm"
      variant="default"
      className={cn("ms-auto", className)}
      disabled={!ready}
      aria-label={label}
      onClick={submit}
    >
      {children ?? <Icon name="send" />}
    </InputGroupButton>
  );
};

const Status = ({ activity }: { activity?: string }) => {
  const state = useComposerSubmission();
  const active = state.kind === "submitting" || activity !== undefined;
  const [initial, setInitial] = useState(!active);

  if (initial && (active || state.kind !== "idle")) {
    setInitial(false);
  }

  if (state.kind === "rejected" || state.kind === "uncertain") {
    return (
      <p role="alert" className="w-full px-3 text-caption text-error">
        {state.kind === "rejected"
          ? state.reason
          : "Send unconfirmed. Check the conversation."}
      </p>
    );
  }

  const submitting = state.kind === "submitting";

  return (
    <>
      <output className="sr-only">{submitting ? "Sending" : activity}</output>
      {initial || active ? (
        <BorderBeam
          key={submitting ? state.operationId : "status"}
          effect={initial || submitting ? "sweep" : "orbit"}
          playback={initial || submitting ? "once" : "loop"}
        />
      ) : null}
    </>
  );
};

const defaultSources = {};

const Suggestions = ({
  sources = defaultSources,
  label = "Suggestions",
  ...props
}: Partial<Omit<ComponentProps<typeof EditorSuggestionMenu>, "scopeKey">>) => {
  const references = useComposerReferences();
  const scope = useComposerScopeKey();

  return (
    <EditorSuggestionMenu
      label={label}
      key={referenceScope(scope, references)}
      scopeKey={scope}
      sources={withReferences(sources, references)}
      {...props}
    />
  );
};

const Attach = ({ children = "Attach" }: { children?: ReactNode }) => (
  <Intake.Trigger render={<InputGroupButton />}>{children}</Intake.Trigger>
);

const Attachments = ({
  manager,
  label = "Attachments",
}: {
  manager: AttachmentManager;
  label?: string;
}) => {
  const editor = useEditorInstance();
  const files = useAttachments(manager);

  return files.length > 0 ? (
    <div className="w-full min-w-0 px-3 pt-2 contain-[inline-size]">
      <AttachmentGroup aria-label={label}>
        {files.map((reference) => (
          <UploadAttachment
            key={editorReferenceKey(reference)}
            renderImage={(src) => (
              <AttachmentTrigger
                aria-label={`Preview ${reference.label}`}
                render={<ReferencePreviewTrigger reference={reference} />}
              >
                <AttachmentMedia variant="image">
                  <ReferencePreviewImage alt="" src={src} />
                </AttachmentMedia>
              </AttachmentTrigger>
            )}
            store={manager.uploads}
            id={reference.id}
            size="sm"
            className="max-w-48"
            onRemove={() => {
              runEditorCommand(editor, detachEditorReference(reference));
            }}
          />
        ))}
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
  Suggestions,
  Attach,
  Attachments,
  DropOverlay: DropzoneOverlay,
};

export { Composer };
