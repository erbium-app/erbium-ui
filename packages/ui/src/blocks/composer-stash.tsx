import {
  useComposerActions,
  useComposerStash,
} from "@erbium-ui/react/composer";
import type {
  ComposerShortcut,
  ComposerHeldDraft,
  ComposerStash as Stash,
} from "@erbium-ui/react/composer";
import {
  editorReferenceText,
  projectEditorReferences,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  readTextPreview,
  TEXT_PREVIEW_BYTES,
} from "@erbium-ui/react/reference-preview";
import type { ReferencePreviewResolution } from "@erbium-ui/react/reference-preview";
import { useEffect, useMemo, useState } from "react";

import {
  PreviewText,
  QuickLookContent,
  ReferenceContentView,
} from "#blocks/reference-preview";
import { Button } from "#components/button";
import { Chip, ChipLabel, ChipRemove, ChipTrigger } from "#components/chip";
import { HoverCard, HoverCardTrigger } from "#components/hover-card";
import {
  InlineReferencePreviewLabel,
  InlineReferencePreviewMedia,
  InlineReferencePreviewText,
} from "#components/inline-reference";
import { cn } from "#lib/utils";

const stashShortcut: ComposerShortcut = { mac: "Control+S", other: "Alt+S" };

const stashLabels = {
  stashed: "1 stashed",
  title: "Stashed prompt",
  restore: "Click to restore",
  swap: "Click to swap",
  remove: "Remove",
};

type ComposerStashLabels = typeof stashLabels;

interface ComposerStashProps {
  stash: Stash;
  shortcut?: ComposerShortcut;
  labels?: Partial<ComposerStashLabels>;
  className?: string;
}

interface StashedFile {
  reference: EditorReference;
  file: File;
}

const readStashed = ({ draft, uploads }: ComposerHeldDraft) => {
  const { parts, references } = projectEditorReferences(draft.document);
  const labels = new Map(references.map(({ key, label }) => [key, label]));

  const files = references.flatMap((reference): StashedFile[] => {
    const upload = uploads.find(({ id }) => id === reference.id);

    return upload ? [{ file: upload.file, reference }] : [];
  });

  const onlyFiles =
    files.length === references.length &&
    parts.every((part) => part.type === "reference" || part.text.trim() === "");

  const markdown = parts
    .map((part) =>
      part.type === "text"
        ? part.text
        : editorReferenceText(labels.get(part.key))
    )
    .join("");

  return { files, markdown: onlyFiles ? "" : markdown };
};

const pendingFile: ReferencePreviewResolution = { status: "loading" };

const useHeldFile = (file: File) => {
  const [resolution, setResolution] = useState(pendingFile);

  useEffect(() => {
    let live = true;
    const src = URL.createObjectURL(file);

    const read = async () => {
      const bytes = await file.slice(0, TEXT_PREVIEW_BYTES + 1).arrayBuffer();
      const text = readTextPreview(file.type, new Uint8Array(bytes));

      if (live) {
        setResolution({
          file: { src, type: file.type },
          image: file.type.startsWith("image/") ? { alt: "", src } : undefined,
          status: "ready",
          text: text ?? undefined,
        });
      }
    };

    void read();

    return () => {
      live = false;
      URL.revokeObjectURL(src);
    };
  }, [file]);

  return resolution;
};

const HeldFile = ({ reference, file }: StashedFile) => (
  <section aria-label={reference.label} className="grid gap-related">
    <div className="truncate font-medium text-muted-foreground">
      {reference.label}
    </div>
    <ReferenceContentView
      reference={reference}
      resolution={useHeldFile(file)}
    />
  </section>
);

const StashedPrompt = ({ held }: { held: ComposerHeldDraft }) => {
  const { files, markdown } = useMemo(() => readStashed(held), [held]);

  return (
    <InlineReferencePreviewText>
      {markdown !== "" && <PreviewText markdown text={markdown} />}
      {files.map(({ reference, file }) => (
        <HeldFile key={reference.id} reference={reference} file={file} />
      ))}
    </InlineReferencePreviewText>
  );
};

const ComposerStash = ({
  stash,
  shortcut = stashShortcut,
  labels,
  className,
}: ComposerStashProps) => {
  const { stashed, toggle, empty, disabled } = useComposerStash(
    stash,
    shortcut
  );

  const { focus } = useComposerActions();
  const text = { ...stashLabels, ...labels };

  return (
    <>
      <output className="sr-only">{stashed && text.stashed}</output>
      {stashed && (
        <div className={cn("flex justify-end", className)}>
          <Chip variant="subtle" size="sm">
            <HoverCard>
              <HoverCardTrigger
                render={
                  <ChipTrigger
                    disabled={disabled}
                    focusableWhenDisabled
                    onClick={() => {
                      toggle();
                    }}
                    render={<Button size="xs" variant="embedded" />}
                  />
                }
              >
                <ChipLabel tooltip={false}>{text.stashed}</ChipLabel>
              </HoverCardTrigger>
              <QuickLookContent align="end">
                <InlineReferencePreviewMedia>
                  <StashedPrompt held={stashed} />
                </InlineReferencePreviewMedia>
                <InlineReferencePreviewLabel
                  status={empty ? text.restore : text.swap}
                >
                  {text.title}
                </InlineReferencePreviewLabel>
              </QuickLookContent>
            </HoverCard>
            <ChipRemove
              label={text.remove}
              onClick={() => {
                stash.set(null);
                focus();
              }}
            />
          </Chip>
        </div>
      )}
    </>
  );
};

export { ComposerStash };

export type { ComposerStashLabels, ComposerStashProps };
