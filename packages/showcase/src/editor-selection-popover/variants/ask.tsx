import { Menu } from "@base-ui/react/menu";
import {
  editorCommands,
  useEditorInstance,
  useEditorSelectionText,
} from "@erbium-ui/react/editor";
import {
  SelectionPopover,
  useSelectionPopover,
} from "@erbium-ui/react/selection-popover";
import { isResponseBusy } from "@erbium-ui/react/streaming-response";
import { searchInputClassName } from "@erbium/ui/classes/menu-search";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
} from "@erbium/ui/components/menu";
import {
  SelectionPopoverMenu,
  SelectionPopoverMenuList,
  SelectionPopoverToolbar,
  SelectionPopoverTrigger,
} from "@erbium/ui/components/selection-popover";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "@erbium/ui/editor/editor";
import {
  EditorSelectionPopover,
  EditorSelectionPreview,
} from "@erbium/ui/editor/editor-selection-popover";
import { useRef, useState } from "react";

import { useSimulatedReply } from "#streaming";

const extensions = createEditorExtensions();

const WritingActions = ({ run }: { run: (instruction: string) => void }) => (
  <SelectionPopoverMenuList aria-label="Writing tools">
    {["Improve writing", "Make longer", "Make shorter"].map((action) => (
      <MenuItem
        key={action}
        label={action}
        onClick={() => {
          run(action);
        }}
      >
        {action}
      </MenuItem>
    ))}
    <MenuSub>
      <MenuSubTrigger label="Change tone">Change tone</MenuSubTrigger>
      <MenuSubContent>
        <MenuItem
          onClick={() => {
            run("Friendly");
          }}
        >
          Friendly
        </MenuItem>
        <MenuSub>
          <MenuSubTrigger>Professional</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem
              onClick={() => {
                run("Formal");
              }}
            >
              Formal
            </MenuItem>
            <MenuItem
              onClick={() => {
                run("Direct");
              }}
            >
              Direct
            </MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuSubContent>
    </MenuSub>
  </SelectionPopoverMenuList>
);

// Local sample responses. In an app, send the instruction and selection to your model.
const suggest = (text: string, instruction: string) => {
  switch (instruction.toLowerCase()) {
    case "make shorter": {
      return text.split(" ").slice(0, 5).join(" ");
    }

    case "friendly": {
      return `Here's an idea: ${text}`;
    }

    case "formal": {
      return `Please consider the following proposal: ${text}`;
    }

    case "direct": {
      return text.replace(/^(?:we think |we believe )/iu, "");
    }

    case "improve writing": {
      return text
        .replaceAll("in order to", "to")
        .replaceAll("a lot of", "many");
    }

    default: {
      return `${text} A quick example can help readers understand the idea and see how it applies to their own work.`;
    }
  }
};

const Prompt = () => {
  const [query, setQuery] = useState("");
  const editor = useEditorInstance();
  const text = useEditorSelectionText();
  const { back, dismiss } = useSelectionPopover();
  const input = useRef<HTMLInputElement>(null);

  const [request, setRequest] = useState<{
    instruction: string;
    text: string;
    continuation: boolean;
  } | null>(null);

  const { text: draft, status, start } = useSimulatedReply();
  const loading = isResponseBusy(status);

  const run = (instruction: string) => {
    input.current?.focus();
    setQuery("");
    const suggestion = suggest(text, instruction) || text;
    const continuation = suggestion.startsWith(text) && suggestion !== text;
    setRequest({ instruction, text, continuation });
    void start(continuation ? suggestion.slice(text.length) : suggestion);
  };

  const submit = () => {
    const instruction = query.trim();

    if (instruction && !loading) {
      run(instruction);
    }
  };

  if (!editor) {
    return null;
  }

  // For continuations, show just the new words after the original selection.
  const result = request?.continuation === true ? text + draft : draft;

  const apply = (below: boolean) => {
    const { selection, tr, schema } = editor.state;

    if (below) {
      tr.insert(
        selection.$to.depth ? selection.$to.after(1) : selection.to,
        schema.nodes.paragraph.create(null, schema.text(result))
      );
    } else {
      tr.insertText(result, selection.from, selection.to);
    }

    editor.view.dispatch(tr);
    dismiss();
    editor.commands.focus();
  };

  return (
    <Menu.FilterProvider
      autoHighlight="always"
      value={query}
      onValueChange={setQuery}
    >
      <SelectionPopoverMenu value="ask" aria-label="Ask AI">
        <div className="flex embedded-input-row items-center rounded-lg surface-overlay">
          <SelectionPopover.MenuInput
            className={searchInputClassName}
            ref={input}
            onSubmitValue={run}
            aria-label="Writing prompt"
            placeholder="Ask AI anything…"
            readOnly={loading}
          />

          <Button
            size="icon-xs"
            className="rounded-full"
            type="button"
            onClick={submit}
            aria-label="Send prompt"
            disabled={loading || !query.trim()}
          >
            <Icon name="arrow-up" />
          </Button>
        </div>

        {draft && request?.text === text && (
          <EditorSelectionPreview>{draft}</EditorSelectionPreview>
        )}
        {(!request || request.text !== text) && <WritingActions run={run} />}
        {request?.text === text && loading && (
          <output className="w-fit rounded-lg surface-overlay p-2">
            Writing…
          </output>
        )}
        {request?.text === text && !loading && draft && (
          <SelectionPopoverMenuList aria-label="Review suggestion">
            <MenuItem
              label="Accept"
              onClick={() => {
                apply(false);
              }}
            >
              Accept
            </MenuItem>
            <MenuItem
              label="Discard"
              onClick={() => {
                back();
              }}
            >
              Discard
            </MenuItem>
            <MenuItem
              label="Insert below"
              onClick={() => {
                apply(true);
              }}
            >
              Insert below
            </MenuItem>
            <MenuItem
              label="Try again"
              onClick={() => {
                run(request.instruction);
              }}
            >
              Try again
            </MenuItem>
          </SelectionPopoverMenuList>
        )}
      </SelectionPopoverMenu>
    </Menu.FilterProvider>
  );
};

const Tools = () => {
  const { active, view } = useSelectionPopover();
  const text = useEditorSelectionText();

  return (
    <>
      <SelectionPopoverToolbar aria-label="Text formatting">
        {text && (
          <SelectionPopoverTrigger view="ask">
            <Icon name="sparkles" />
            Ask AI
          </SelectionPopoverTrigger>
        )}
        <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
          <Icon name="bold" />
        </EditorToolbarButton>
      </SelectionPopoverToolbar>
      {active && view === "ask" && <Prompt />}
    </>
  );
};

export default function AskExample() {
  return (
    <Editor
      extensions={extensions}
      label="Draft"
      className="w-full max-w-xl rounded-lg border border-border"
      defaultValue="<p>We think a lot of teams share early drafts in order to get feedback.</p>"
    >
      <EditorContent className="[&_.tiptap]:min-h-32 [&_.tiptap]:p-3" />
      <EditorSelectionPopover>
        <Tools />
      </EditorSelectionPopover>
    </Editor>
  );
}
