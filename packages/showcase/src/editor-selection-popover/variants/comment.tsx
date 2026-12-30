import { Composer as HeadlessComposer } from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import {
  useEditorSelectionTarget,
  useEditorSelectionText,
} from "@erbium-ui/react/editor";
import type { EditorSelectionTarget } from "@erbium-ui/react/editor";
import { useSelectionPopover } from "@erbium-ui/react/selection-popover";
import { Composer } from "@erbium/ui/blocks/composer";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupButton } from "@erbium/ui/components/input-group";
import {
  SelectionPopoverPanel,
  SelectionPopoverToolbar,
  SelectionPopoverTrigger,
} from "@erbium/ui/components/selection-popover";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { EditorSelectionPopover } from "@erbium/ui/editor/editor-selection-popover";
import { useToggle } from "@erbium/ui/hooks/use-toggle";
import { useEffect, useRef, useState } from "react";

const extensions = createEditorExtensions();

type Note = Pick<ComposerMessage, "document" | "text">;

interface Draft {
  note: Note;
  selection: EditorSelectionTarget["selection"];
}

const FocusDraft = () => {
  const editor = useEditorInstance();

  useEffect(() => {
    editor?.commands.focus("end");
  }, [editor]);

  return null;
};

interface CommentInputProps {
  scopeKey: string;
  label: string;
  submit: string;
  initial?: Note;
  missingTarget?: boolean;
  onCancel: () => void;
  onPost: (note: Note) => void;
}

const CommentInput = ({
  scopeKey,
  label,
  submit,
  initial,
  missingTarget = false,
  onCancel,
  onPost,
}: CommentInputProps) => (
  <Composer.Root
    scopeKey={scopeKey}
    label={label}
    defaultValue={initial?.document}
    blocked={missingTarget}
    onSubmit={({ document, text }) => {
      onPost({ document, text });
    }}
  >
    <FocusDraft />
    <Composer.Frame>
      <Composer.Input compact placeholder={`${label}…`} />
      <Composer.Toolbar>
        {missingTarget && <output>The selected text was removed.</output>}
        <InputGroupButton className="ms-auto" onClick={onCancel}>
          Cancel
        </InputGroupButton>
        <HeadlessComposer.Submit
          render={<InputGroupButton variant="default" />}
        >
          {submit}
        </HeadlessComposer.Submit>
      </Composer.Toolbar>
    </Composer.Frame>
    <Composer.Error />
  </Composer.Root>
);

const CommentComposer = ({ onPost }: { onPost: (draft: Draft) => void }) => {
  const editor = useEditorInstance();
  const target = useEditorSelectionTarget();
  const { back, dismiss } = useSelectionPopover();

  return (
    <CommentInput
      scopeKey="selection-comment"
      label="Add a comment"
      submit="Post"
      missingTarget={!target}
      onCancel={() => {
        back();
      }}
      onPost={(note) => {
        const selection = target?.getSelection();

        if (!selection) {
          throw new Error("The selected text was removed.");
        }

        onPost({ note, selection });
        dismiss();
        editor?.commands.focus();
      }}
    />
  );
};

const CommentTools = ({ onPost }: { onPost: (draft: Draft) => void }) => {
  const text = useEditorSelectionText();
  const target = useEditorSelectionTarget();

  return (
    <>
      {text && (
        <SelectionPopoverToolbar aria-label="Selection">
          <SelectionPopoverTrigger view="comment">
            <Icon name="message-square" />
            Comment
          </SelectionPopoverTrigger>
        </SelectionPopoverToolbar>
      )}
      <SelectionPopoverPanel
        value="comment"
        anchor={target?.anchor}
        aria-label="Add a comment"
        className="w-80 p-0"
      >
        <CommentComposer onPost={onPost} />
      </SelectionPopoverPanel>
    </>
  );
};

interface Entry {
  id: string;
  note: Note;
}

interface Thread extends Entry {
  quote: string;
}

// Each reply and edit owns its history. Editing a note leaves a draft reply open.
const ThreadAction = ({
  id,
  note,
  onPost,
}: {
  id: string;
  note?: Note;
  onPost: (note: Note) => void;
}) => {
  const [open, toggle] = useToggle();
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (!open && returnFocus.current) {
      button.current?.focus();
      returnFocus.current = false;
    }
  }, [open]);

  const close = () => {
    returnFocus.current = true;
    toggle();
  };

  if (open) {
    return (
      <CommentInput
        scopeKey={note ? `edit:${id}` : `reply:${id}`}
        label={note ? "Edit comment" : "Write a reply"}
        submit={note ? "Save" : "Reply"}
        initial={note}
        onCancel={close}
        onPost={(next) => {
          onPost(next);
          close();
        }}
      />
    );
  }

  return (
    <>
      {note && <p className="whitespace-pre-wrap">{note.text}</p>}
      <Button
        ref={button}
        className="justify-self-start"
        variant="ghost"
        size="xs"
        onClick={toggle}
      >
        {note ? "Edit" : "Reply"}
      </Button>
    </>
  );
};

const CommentThread = ({ thread }: { thread: Thread }) => {
  const [entries, setEntries] = useState<Entry[]>([thread]);

  const edit = (id: string, note: Note) => {
    setEntries((previous) =>
      previous.map((entry) => (entry.id === id ? { id, note } : entry))
    );
  };

  return (
    <article className="grid gap-related text-body">
      <blockquote className="border-s-2 border-primary ps-2 text-caption text-muted-foreground">
        {thread.quote}
      </blockquote>
      {entries.map(({ id, note }) => (
        <div
          key={id}
          className={
            id === thread.id ? "grid gap-tight" : "grid gap-tight ps-4"
          }
        >
          <ThreadAction
            id={id}
            note={note}
            onPost={(next) => {
              edit(id, next);
            }}
          />
        </div>
      ))}
      <ThreadAction
        id={thread.id}
        onPost={(note) => {
          const reply = { id: crypto.randomUUID(), note };
          setEntries((previous) => [...previous, reply]);
        }}
      />
    </article>
  );
};

export default function CommentExample() {
  const [comments, setComments] = useState<Thread[]>([]);

  // A thread provider would attach its ID to the native selection here.
  // This example keeps the quote and discussion in memory.
  const post = ({ note, selection }: Draft) => {
    const quote = selection.$from.doc.textBetween(
      selection.from,
      selection.to,
      " "
    );

    const entry = { note, quote, id: crypto.randomUUID() };

    setComments((previous) => [...previous, entry]);
  };

  return (
    <div className="grid w-full max-w-lg gap-group">
      <Editor
        className="rounded-lg border border-border"
        extensions={extensions}
        label="Draft"
        defaultValue="<p>We plan to publish the first draft on Friday. The review period will last two days.</p>"
      >
        <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:p-3" />
        <EditorSelectionPopover>
          <CommentTools onPost={post} />
        </EditorSelectionPopover>
      </Editor>
      {comments.map((thread) => (
        <CommentThread key={thread.id} thread={thread} />
      ))}
    </div>
  );
}
