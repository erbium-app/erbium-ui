import {
  useComposerActions,
  useComposerAvailability,
  useComposerStash,
} from "@erbium-ui/react/composer";
import type {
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
import { Button, ButtonShortcut } from "#components/button";
import { Chip, ChipLabel, ChipRemove, ChipTrigger } from "#components/chip";
import { HoverCard, HoverCardTrigger } from "#components/hover-card";
import {
  InlineReferencePreviewLabel,
  InlineReferencePreviewMedia,
  InlineReferencePreviewText,
} from "#components/inline-reference";
import { mainChord, useComposerShortcut } from "#lib/use-composer-shortcut";
import type { ComposerShortcut } from "#lib/use-composer-shortcut";
import { cn } from "#lib/utils";

/*
 * Control+S saves the page everywhere but on a Mac, where Option+S types a letter in some
 * languages. Each platform gets the one its browsers leave free.
 */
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
  /**
   * Sets the draft aside, or brings back the one set aside. Control+S on a Mac and Alt+S
   * elsewhere by default.
   */
  shortcut?: ComposerShortcut;
  labels?: Partial<ComposerStashLabels>;
  className?: string;
}

interface StashedFile {
  reference: EditorReference;
  file: File;
}

/** What a stashed draft says, as the Markdown it would be sent as, and the files it holds. */
const readStashed = ({ draft, uploads }: ComposerHeldDraft) => {
  const { parts, references } = projectEditorReferences(draft.document);
  const labels = new Map(references.map(({ key, label }) => [key, label]));

  const files = references.flatMap((reference): StashedFile[] => {
    const upload = uploads.find(({ id }) => id === reference.id);

    return upload ? [{ file: upload.file, reference }] : [];
  });

  // The files show under their own names, so a prompt of files alone needs no list of them.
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

/** Reads a held file as the resolution its chip had, for as long as the card shows it. */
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

/**
 * Lets the reader set the draft aside from the keyboard to write something else first. While one
 * is set aside, a chip says so: it brings the prompt back, shows it on hover, and can remove it.
 * Render it in the root, above the frame.
 */
const ComposerStash = ({
  stash,
  shortcut = stashShortcut,
  labels,
  className,
}: ComposerStashProps) => {
  const { stashed, toggle } = useComposerStash(stash);
  const { focus } = useComposerActions();
  const availability = useComposerAvailability();
  const text = { ...stashLabels, ...labels };
  const empty = availability === "empty";

  useComposerShortcut(shortcut, () => {
    toggle();

    // Never the browser's, even with nothing to set aside.
    return true;
  });

  const chord = stashed ? mainChord(shortcut) : null;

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
                    // A draft being sent, or with a file on its way, cannot change places.
                    disabled={
                      !empty &&
                      availability !== "ready" &&
                      availability !== "blocked"
                    }
                    focusableWhenDisabled
                    onClick={() => {
                      toggle();
                    }}
                    render={<Button size="xs" variant="embedded" />}
                  />
                }
              >
                <ChipLabel tooltip={false}>{text.stashed}</ChipLabel>
                {chord !== null && <ButtonShortcut hotkey={chord} />}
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
                // The button leaves with the prompt, so the draft takes the focus.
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
