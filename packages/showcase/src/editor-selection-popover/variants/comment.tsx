import { Composer as HeadlessComposer } from "@erbium-ui/react/composer";
import {
  useEditorSelectionTarget,
  useEditorSelectionText,
} from "@erbium-ui/react/editor";
import type { EditorSelectionTarget } from "@erbium-ui/react/editor";
import { useSelectionPopover } from "@erbium-ui/react/selection-popover";
import { Composer } from "@erbium/ui/blocks/composer";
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
import { useState } from "react";

const extensions = createEditorExtensions();

interface Draft {
  body: string;
  selection: EditorSelectionTarget["selection"];
}

const CommentComposer = ({ onPost }: { onPost: (draft: Draft) => void }) => {
  const editor = useEditorInstance();
  const target = useEditorSelectionTarget();
  const { back, dismiss } = useSelectionPopover();

  return (
    <Composer.Root
      scopeKey="selection-comment"
      label="Comment"
      blocked={!target}
      onSubmit={({ text }) => {
        const selection = target?.getSelection();

        if (!selection) {
          throw new Error("The selected text was removed.");
        }

        onPost({ body: text.trim(), selection });
        dismiss();
        editor?.commands.focus();
      }}
    >
      <Composer.Frame>
        <Composer.Input compact placeholder="Add a comment…" />
        <Composer.Toolbar>
          {!target && <output>The selected text was removed.</output>}
          <InputGroupButton
            className="ms-auto"
            onClick={() => {
              back();
            }}
          >
            Cancel
          </InputGroupButton>
          <HeadlessComposer.Submit
            render={<InputGroupButton variant="default" />}
          >
            Post
          </HeadlessComposer.Submit>
        </Composer.Toolbar>
      </Composer.Frame>
      <Composer.Error />
    </Composer.Root>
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

interface CommentEntry {
  id: string;
  quote: string;
  body: string;
}

export default function CommentExample() {
  const [comments, setComments] = useState<CommentEntry[]>([]);

  // A thread provider would attach its ID to the native selection here.
  // This local example only keeps a quote and the comment.
  const post = ({ body, selection }: Draft) => {
    const quote = selection.$from.doc.textBetween(
      selection.from,
      selection.to,
      " "
    );

    const entry = { body, quote, id: crypto.randomUUID() };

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
      <div aria-live="polite" className="grid gap-related empty:hidden">
        {comments.map(({ id, quote, body }) => (
          <div key={id} className="grid gap-tight text-body">
            <blockquote className="border-s-2 border-primary ps-2 text-caption text-muted-foreground">
              {quote}
            </blockquote>
            <p className="whitespace-pre-wrap">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
