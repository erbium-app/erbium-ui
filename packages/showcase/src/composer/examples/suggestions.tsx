import { readEditorAttachments } from "@erbium-ui/react/editor/reference";
import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@erbium/ui/components/dialog";
import { FieldSet } from "@erbium/ui/components/field";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { cn } from "@erbium/ui/lib/utils";
import { closeHistory } from "@tiptap/pm/history";
import { Selection } from "@tiptap/pm/state";
import { useState } from "react";

interface SuggestionsProps {
  prompts: readonly string[];
  className?: string;
  label?: string;
}

/** Host suggestions are literal text. They never run commands or submit the draft. */
const Suggestions = ({
  prompts,
  className,
  label = "Suggested prompts",
}: SuggestionsProps) => {
  const editor = useEditorInstance();
  const [pending, setPending] = useState<string | null>(null);

  if (prompts.length === 0) {
    return null;
  }

  const insert = (prompt: string, append: boolean) => {
    if (editor?.isEditable !== true || editor.isDestroyed) {
      return;
    }

    const { tr, schema } = editor.state;

    const paragraphs = prompt
      .split(/\r?\n/u)
      .map((line) =>
        schema.nodes.paragraph.create(
          null,
          line === "" ? null : schema.text(line)
        )
      );

    // A replacement changes the wording. Keep each attached resource in the draft.
    if (!append) {
      const references = readEditorAttachments(tr.doc);

      if (references.length > 0) {
        const chips = references.map((reference) =>
          schema.nodes.reference.create(reference)
        );

        paragraphs.unshift(schema.nodes.paragraph.create(null, chips));
      }
    }

    const end = tr.doc.content.size;

    closeHistory(tr).replaceWith(append ? end : 0, end, paragraphs);
    tr.setSelection(Selection.atEnd(tr.doc));
    editor.view.dispatch(tr.scrollIntoView());
    // Separate the insertion from typing on both sides.
    editor.view.dispatch(closeHistory(editor.state.tr));
    editor.view.focus();
    setPending(null);
  };

  return (
    <div className={cn("@container min-w-0", className)}>
      <FieldSet
        aria-label={label}
        className="flex min-w-0 scroll-fade-x flex-row gap-related overflow-x-auto p-1 @sm:flex-wrap"
      >
        {prompts.map((prompt) => (
          <Button
            key={prompt}
            type="button"
            size="sm"
            variant="outline"
            disabled={editor?.isEditable !== true}
            className="h-auto min-h-control-sm max-w-full shrink-0 text-start whitespace-normal"
            onClick={() => {
              if (editor?.isEmpty === true) {
                insert(prompt, false);
              } else {
                setPending(prompt);
              }
            }}
          >
            {prompt}
          </Button>
        ))}
      </FieldSet>
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
      >
        <DialogPanel
          showCloseButton={false}
          finalFocus={() => editor?.view.dom ?? false}
        >
          <DialogHeader className="pb-4">
            <DialogTitle>Use this suggestion?</DialogTitle>
            <DialogDescription>{pending}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="ghost" />}>
              Cancel
            </DialogClose>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (pending !== null) {
                  insert(pending, false);
                }
              }}
            >
              Replace
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (pending !== null) {
                  insert(pending, true);
                }
              }}
            >
              Append
            </Button>
          </DialogFooter>
        </DialogPanel>
      </Dialog>
    </div>
  );
};

const FollowUps = (props: SuggestionsProps) => (
  <Suggestions label="Suggested follow-ups" {...props} />
);

export { Suggestions, FollowUps };
