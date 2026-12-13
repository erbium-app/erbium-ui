import { act, fireEvent, render, screen } from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it, vi } from "vite-plus/test";

import { runEditorCommand } from "#editor/core";
import { Editor, EditorSuggestionMenu as Menu } from "#editor/index";
import { createComposerExtensions } from "#editor/presets/composer";
import { readBlockDocument } from "#editor/schema/index";

import {
  attachEditorReference,
  attachEditorReferences,
  createEditorReferenceExtensions,
  detachEditorReference,
  editorReferenceItem,
  editorReferenceKey,
  insertEditorReference,
  moveEditorAttachment,
  projectEditorReferences,
  readEditorAttachments,
  readEditorReferences,
  restoreEditorReferences,
} from "./index";
import type {
  EditorReference,
  EditorReferenceOptions,
  EditorReferenceProjection,
} from "./index";

// Two attached images, and an earlier chat image that shares a label with the first.
const image1: EditorReference = {
  scope: "draft-7",
  id: "upload-a",
  kind: "image",
  label: "Image 1",
};

const image2: EditorReference = {
  scope: "draft-7",
  id: "upload-b",
  kind: "image",
  label: "Image 2",
};

const earlier: EditorReference = {
  scope: "chat-3",
  id: "message-9/image-0",
  kind: "image",
  label: "Image 1",
};

const ref = (reference: EditorReference): JSONContent => ({
  type: "reference",
  attrs: { ...reference },
});

const text = (value: string, marks?: JSONContent["marks"]): JSONContent => ({
  type: "text",
  text: value,
  ...(marks && { marks }),
});

const paragraph = (...content: JSONContent[]): JSONContent => ({
  type: "paragraph",
  content,
});

const doc = (
  content: JSONContent[],
  attachments: EditorReference[] = [image1, image2]
): JSONContent => ({ type: "doc", attrs: { attachments }, content });

const createEditor = (
  content?: JSONContent,
  options: EditorReferenceOptions & { onSubmit?: () => void } = {}
) => {
  const { onSubmit, ...referenceOptions } = options;

  return new TiptapEditor({
    extensions: createComposerExtensions({
      extensions: createEditorReferenceExtensions(referenceOptions),
      onSubmit,
    }),
    content,
  });
};

const markup = (node: Node) => new XMLSerializer().serializeToString(node);

const keys = (editor: TiptapEditor) =>
  readEditorReferences(editor.state.doc).map(editorReferenceKey);

const positionsOf = (editor: TiptapEditor) => {
  const found: number[] = [];

  editor.state.doc.descendants((node, position) => {
    if (node.type.name === "reference") {
      found.push(position);
    }
  });

  return found;
};

describe("inline reference", () => {
  it("inserts a permitted resource from @ in one undoable edit without sending", async () => {
    const onSubmit = vi.fn<() => void>();
    const editor = createEditor(doc([paragraph()]), { onSubmit });

    try {
      render(
        <Editor.Root editor={editor}>
          <Editor.Content />
          <Menu.Root
            scopeKey="draft-7"
            sources={{
              "@": {
                allowSpaces: true,
                items: [image1, image2, earlier].map((item) =>
                  editorReferenceItem(item, {
                    label:
                      item.scope === "chat-3"
                        ? `${item.label}, earlier in chat`
                        : `${item.label}, attached`,
                  })
                ),
              },
            }}
          >
            <Menu.Popup>
              <Menu.List aria-label="Images" />
            </Menu.Popup>
          </Menu.Root>
        </Editor.Root>
      );

      act(() => {
        editor.view.dom.focus();
        editor.commands.insertContent("Use @Image 1");
      });

      // Equal labels stay distinct rows with distinct identities.
      const options = await screen.findAllByRole("option");

      expect(options.map((option) => option.textContent)).toStrictEqual([
        "Image 1, attached",
        "Image 1, earlier in chat",
      ]);

      const state = () => ({
        text: editor.getText(),
        keys: keys(editor),
        focused: document.activeElement === editor.view.dom,
        sent: onSubmit.mock.calls.length,
      });

      fireEvent.keyDown(editor.view.dom, { key: "ArrowDown" });
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });

      expect(state()).toStrictEqual({
        text: "Use @Image 1 ",
        keys: [editorReferenceKey(earlier)],
        focused: true,
        sent: 0,
      });

      // Pointer selection runs the same command.
      act(() => {
        editor.commands.insertContent("and @Image 2");
      });
      fireEvent.click(await screen.findByRole("option", { name: /Image 2/u }));

      const chosen = state();

      expect(chosen).toStrictEqual({
        text: "Use @Image 1 and @Image 2 ",
        keys: [editorReferenceKey(earlier), editorReferenceKey(image2)],
        focused: true,
        sent: 0,
      });

      // Redo scrolls to the selection; jsdom ranges have no layout to measure.
      const layout = document.createElement("span");

      Object.assign(Range.prototype, {
        getBoundingClientRect: () => layout.getBoundingClientRect(),
        getClientRects: () => layout.getClientRects(),
      });

      act(() => {
        editor.commands.undo();
      });
      const undone = state();

      act(() => {
        editor.commands.redo();
      });

      expect([undone, state()]).toStrictEqual([
        {
          text: "Use @Image 1 and @Image 2",
          keys: [editorReferenceKey(earlier)],
          focused: true,
          sent: 0,
        },
        chosen,
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("moves the caret around adjacent atoms and deletes one occurrence at a time", () => {
    const editor = createEditor(
      doc([
        paragraph(text("a"), ref(image1), ref(image1), ref(image2), text("b")),
      ])
    );

    try {
      const [first, second] = positionsOf(editor);

      // A caret fits between adjacent references, and each atom is one position wide.
      expect(second).toBe((first ?? 0) + 1);
      expect(
        TextSelection.between(
          editor.state.doc.resolve((first ?? 0) + 1),
          editor.state.doc.resolve((first ?? 0) + 1)
        ).from
      ).toBe((first ?? 0) + 1);

      // Backspace on a selected atom removes that occurrence only. A caret Backspace is the
      // browser's own deletion of the same single position.
      editor.view.dispatch(
        editor.state.tr.setSelection(
          NodeSelection.create(editor.state.doc, second ?? 0)
        )
      );
      editor.commands.keyboardShortcut("Backspace");

      expect(keys(editor)).toStrictEqual([
        editorReferenceKey(image1),
        editorReferenceKey(image2),
      ]);
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([
        image1,
        image2,
      ]);
      expect(editor.getText()).toBe("a@Image 1@Image 2b");
    } finally {
      editor.destroy();
    }
  });

  it("keeps identity under marks and exports labels only", () => {
    const editor = createEditor(
      doc([paragraph(text("Use "), ref(image2), text(" here"))])
    );

    try {
      editor.commands.selectAll();
      editor.commands.toggleBold();

      const [node] = readEditorReferences(editor.state.doc);
      const position = positionsOf(editor)[0] ?? 0;

      expect(node).toStrictEqual(image2);
      expect(
        editor.state.doc.nodeAt(position)?.marks.map((mark) => mark.type.name)
      ).toStrictEqual(["bold"]);

      const { text: plain, dom } = editor.view.serializeForClipboard(
        editor.state.selection.content()
      );

      // Markdown closes the marks around the atom; the label stays readable.
      expect(plain).toBe("**Use** @Image 2 **here**");
      expect(dom.textContent).toBe("Use @Image 2 here");

      for (const secret of [image2.id, image2.scope, "upload", "draft"]) {
        expect(markup(dom)).not.toContain(secret);
        expect(plain).not.toContain(secret);
      }

      // The page schema rejects the atom.
      expect(() => readBlockDocument(editor.getJSON())).toThrow(
        /Unknown node/u
      );
    } finally {
      editor.destroy();
    }
  });

  it("turns pasted references into plain text, including its own copied HTML", () => {
    // jsdom has no ClipboardEvent; ProseMirror only needs an event to pass along.
    vi.stubGlobal("ClipboardEvent", class extends Event {});

    const editor = createEditor(doc([paragraph(ref(image1))]));

    try {
      editor.commands.selectAll();

      const { dom } = editor.view.serializeForClipboard(
        editor.state.selection.content()
      );

      editor.commands.setContent(doc([paragraph()]));
      editor.view.pasteHTML(markup(dom));
      editor.view.pasteHTML(
        `<span data-type="reference" data-id="${image2.id}" data-scope="${image2.scope}" data-kind="image">@Image 2</span>`
      );
      editor.view.pasteText(
        JSON.stringify({ type: "reference", attrs: image2 })
      );

      expect(readEditorReferences(editor.state.doc)).toStrictEqual([]);
      expect(editor.getText()).toContain("@Image 1@Image 2");
    } finally {
      vi.unstubAllGlobals();
      editor.destroy();
    }
  });

  it("restores only accepted references and fails closed", () => {
    const stored = doc(
      [
        paragraph(
          text("A ", [{ type: "italic" }]),
          ref(image1),
          { type: "reference", attrs: { ...earlier, label: "‮Image\u0007" } },
          { type: "reference", attrs: { scope: "draft-7", label: "Forged" } },
          ref({ ...image2, scope: "draft-8" })
        ),
      ],
      [image1, { ...image2, scope: "draft-8" }]
    );

    const restored = restoreEditorReferences(
      stored,
      (reference) =>
        reference.kind === "image" &&
        ["draft-7", "chat-3"].includes(reference.scope)
    );

    const editor = createEditor(restored);

    try {
      expect(readEditorReferences(editor.state.doc)).toStrictEqual([
        image1,
        { ...earlier, label: "Image" },
      ]);
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([image1]);
      expect(editor.getText()).toBe("A @Image 1@Image@Forged@Image 2");
    } finally {
      editor.destroy();
    }
  });

  it("renders read-only drafts without editing", () => {
    const editor = createEditor(doc([paragraph(text("See "), ref(image1))]));

    try {
      editor.setEditable(false);

      expect(editor.view.dom.textContent).toBe("See @Image 1");
      expect(markup(editor.view.dom)).not.toContain(image1.id);
      expect(
        runEditorCommand(editor, detachEditorReference(image1))
      ).toBeFalsy();
    } finally {
      editor.destroy();
    }
  });

  it("never submits a selected reference without a usable preview", () => {
    const onSubmit = vi.fn<() => void>();
    const editor = createEditor(doc([paragraph(ref(image1))]), { onSubmit });

    try {
      editor.commands.setNodeSelection(1);
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(keys(editor)).toStrictEqual([editorReferenceKey(image1)]);
    } finally {
      editor.destroy();
    }
  });

  it("activates a selected reference with Enter instead of sending", () => {
    const onSubmit = vi.fn<() => void>();

    const onActivate =
      vi.fn<NonNullable<EditorReferenceOptions["onActivate"]>>();

    const editor = createEditor(doc([paragraph(text("x"), ref(image2))]), {
      onSubmit,
      onActivate,
    });

    try {
      editor.view.dispatch(
        editor.state.tr.setSelection(
          NodeSelection.create(editor.state.doc, positionsOf(editor)[0] ?? 0)
        )
      );
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });

      const activated = onActivate.mock.calls.map(
        ([details]) => details.reference
      );

      const sent = onSubmit.mock.calls.length;

      editor.commands.setTextSelection(1);
      fireEvent.keyDown(editor.view.dom, { key: "Enter" });

      // A caret elsewhere sends as usual, and activates nothing.
      expect({ activated, sent }).toStrictEqual({
        activated: [image2],
        sent: 0,
      });
      expect([
        onActivate.mock.calls.length,
        onSubmit.mock.calls.length,
      ]).toStrictEqual([1, 1]);
    } finally {
      editor.destroy();
    }
  });
});

// Two paragraphs and a list mention Image 1 three times, beside Image 2 and a chat image that
// shares Image 1's label but is only host context.
const draft = () =>
  doc([
    paragraph(
      text("Light from "),
      ref(image1),
      text(", pose from "),
      ref(image2),
      text(".")
    ),
    paragraph(text("Match "), ref(earlier), text(" and "), ref(image1)),
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [paragraph(text("Again "), ref(image1), text(" twice"))],
        },
      ],
    },
  ]);

describe("removing an attachment", () => {
  it("removes every mention with the attachment in one Undo step", () => {
    const editor = createEditor(draft());

    try {
      const original = editor.getJSON();

      // An intervening edit just before the removal stays its own step.
      editor.commands.insertContentAt(1, "Note. ");

      const before = editor.getJSON();
      const ran = runEditorCommand(editor, detachEditorReference(image1));
      const removed = editor.getJSON();

      // And so does one just after it.
      editor.commands.insertContentAt(1, "Later. ");

      const history = [
        () => editor.commands.undo(),
        () => editor.commands.undo(),
        () => editor.commands.redo(),
        () => editor.commands.undo(),
        () => editor.commands.undo(),
      ].map((step) => {
        step();

        return editor.getJSON();
      });

      expect({
        ran,
        keys: readEditorReferences(removed).map(editorReferenceKey),
        attachments: readEditorAttachments(removed),
      }).toStrictEqual({
        ran: true,
        keys: [editorReferenceKey(image2), editorReferenceKey(earlier)],
        attachments: [image2],
      });
      expect(history).toStrictEqual([
        removed,
        before,
        removed,
        before,
        original,
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("keeps duplicate attachments and unchanged moves out of Undo", () => {
    const editor = createEditor(draft());

    try {
      runEditorCommand(editor, attachEditorReference(earlier));
      runEditorCommand(editor, attachEditorReference(earlier));
      runEditorCommand(editor, moveEditorAttachment(earlier, 2));
      editor.commands.undo();
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([
        image1,
        image2,
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("attaches a batch in one Undo step without taking focus", () => {
    const editor = createEditor(doc([paragraph()], []));
    const upload = { ...image1, id: "upload-c", label: "Image 3" };

    try {
      expect(
        runEditorCommand(
          editor,
          attachEditorReferences([earlier, upload, earlier]),
          editor.chain()
        )
      ).toBeTruthy();
      expect(editor.isFocused).toBeFalsy();
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([
        earlier,
        upload,
      ]);

      editor.commands.undo();
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([]);
      expect(
        runEditorCommand(
          editor,
          attachEditorReferences([{ ...upload, id: "" }]),
          editor.chain()
        )
      ).toBeFalsy();
    } finally {
      editor.destroy();
    }
  });

  it("rejects attachment commands without the draft extension", () => {
    const editor = new TiptapEditor({ extensions: createComposerExtensions() });

    try {
      expect(
        runEditorCommand(editor, attachEditorReference(image1))
      ).toBeFalsy();
    } finally {
      editor.destroy();
    }
  });

  it("does not replace code with an invalid reference", () => {
    const editor = createEditor(
      doc([{ type: "codeBlock", content: [text("keep")] }])
    );

    try {
      editor.commands.setTextSelection({ from: 1, to: 5 });
      expect(
        runEditorCommand(editor, insertEditorReference(image1))
      ).toBeFalsy();
      expect(editor.getText()).toBe("keep");
    } finally {
      editor.destroy();
    }
  });

  it("attaches once and removes context mentions without touching attachments", () => {
    const editor = createEditor(draft());

    try {
      const attached = [
        runEditorCommand(editor, attachEditorReference(earlier)),
        runEditorCommand(editor, attachEditorReference(earlier)),
      ];

      expect(attached).toStrictEqual([true, true]);
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([
        image1,
        image2,
        earlier,
      ]);

      editor.commands.undo();
      runEditorCommand(editor, detachEditorReference(earlier));

      expect({
        keys: keys(editor),
        attachments: readEditorAttachments(editor.state.doc),
      }).toStrictEqual({
        keys: [
          editorReferenceKey(image1),
          editorReferenceKey(image2),
          editorReferenceKey(image1),
          editorReferenceKey(image1),
        ],
        attachments: [image1, image2],
      });
      expect(
        runEditorCommand(
          editor,
          detachEditorReference({ scope: "draft-7", id: "missing" })
        )
      ).toBeFalsy();
    } finally {
      editor.destroy();
    }
  });
});

// A fake host: its store maps scoped identities to media it may send. Labels and positions
// play no part in the lookup.
const media = new Map<string, { type: "image"; url: string }>([
  [editorReferenceKey(image1), { type: "image", url: "blob:pose" }],
  [editorReferenceKey(image2), { type: "image", url: "blob:lighting" }],
  [editorReferenceKey(earlier), { type: "image", url: "https://cdn/m9-0" }],
]);

type AgentInput =
  | { type: "text"; text: string }
  | { type: "image"; url: string; key: string };

const toAgentInput = (
  projection: EditorReferenceProjection,
  authorized: (key: string) => boolean
) => {
  const resolved = new Map(
    projection.references.flatMap((entry) => {
      const key = editorReferenceKey(entry);
      const input = authorized(key) ? media.get(key) : undefined;

      return input ? [[entry.key, input] as const] : [];
    })
  );

  const unresolved = projection.references
    .map((entry) => entry.key)
    .filter((key) => !resolved.has(key));

  if (unresolved.length > 0) {
    return { ok: false as const, unresolved };
  }

  const content: AgentInput[] = [
    ...[...resolved].map(([key, input]) => ({ ...input, key })),
    {
      type: "text",
      text: projection.parts
        .map((part) => (part.type === "text" ? part.text : `[${part.key}]`))
        .join(""),
    },
  ];

  return { ok: true as const, content };
};

// A string-only route must refuse a draft with references instead of flattening them.
const sendText = (projection: EditorReferenceProjection) => {
  if (projection.references.length > 0) {
    throw new Error("This route cannot carry references.");
  }

  return projection.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
};

describe("agent grounding", () => {
  it("rejects malformed or contradictory resource identities before sending", () => {
    const otherKind = { ...image1, kind: "video" };
    const invalid = { ...image1, id: "" };

    for (const invalidDraft of [
      doc([paragraph(ref(invalid))]),
      doc([paragraph()], [invalid]),
      doc([paragraph(ref(otherKind))]),
      doc([paragraph(ref(image1), ref(otherKind))], []),
      doc([paragraph()], [image1, otherKind]),
    ]) {
      expect(() => projectEditorReferences(invalidDraft)).toThrow(
        /reference|attachment/iu
      );
    }
  });

  it("projects mentions by identity after reordering, with repeated labels in place", () => {
    const editor = createEditor(doc([paragraph()]));

    try {
      editor.commands.insertContent([
        text("Use "),
        ref(image2),
        text(" for "),
        text("lighting", [{ type: "bold" }]),
        text(" and "),
        ref(image1),
        text(" for pose."),
      ]);
      editor.commands.insertContent([
        { type: "hardBreak" },
        text("Keep "),
        ref(earlier),
        text(" and "),
        ref(image2),
        text(" consistent."),
      ]);

      // Reordering the strip changes positions, not what each mention names.
      runEditorCommand(editor, moveEditorAttachment(image2, 0));
      expect(readEditorAttachments(editor.state.doc)).toStrictEqual([
        image2,
        image1,
      ]);

      // Capture an immutable snapshot; later edits cannot change it.
      const snapshot = structuredClone(editor.getJSON());
      editor.commands.clearContent();

      const projection = projectEditorReferences(snapshot);

      expect(projection).toStrictEqual({
        parts: [
          { type: "text", text: "Use " },
          { type: "reference", key: "r1" },
          { type: "text", text: " for **lighting** and " },
          { type: "reference", key: "r2" },
          { type: "text", text: " for pose.  \nKeep " },
          { type: "reference", key: "r3" },
          { type: "text", text: " and " },
          { type: "reference", key: "r1" },
          { type: "text", text: " consistent." },
        ],
        references: [
          { ...image2, key: "r1", mentioned: true, attached: true },
          { ...image1, key: "r2", mentioned: true, attached: true },
          { ...earlier, key: "r3", mentioned: true, attached: false },
        ],
      });

      const input = toAgentInput(projection, () => true);

      expect(input).toStrictEqual({
        ok: true,
        content: [
          { type: "image", url: "blob:lighting", key: "r1" },
          { type: "image", url: "blob:pose", key: "r2" },
          { type: "image", url: "https://cdn/m9-0", key: "r3" },
          {
            type: "text",
            text: "Use [r1] for **lighting** and [r2] for pose.  \nKeep [r3] and [r1] consistent.",
          },
        ],
      });

      // Lost access fails closed instead of sending partial grounding.
      expect(
        toAgentInput(projection, (key) => key !== editorReferenceKey(earlier))
      ).toStrictEqual({ ok: false, unresolved: ["r3"] });
      expect(() => sendText(projection)).toThrow(/cannot carry references/u);
    } finally {
      editor.destroy();
    }
  });

  it("lists unmentioned attachments and ignores markers typed into text", () => {
    const projection = projectEditorReferences(
      doc([paragraph(text("\uE000fake\uE001 "), ref(image1))])
    );

    expect(projection.parts).toStrictEqual([
      { type: "text", text: "\uE000fake\uE001 " },
      { type: "reference", key: "r1" },
    ]);
    expect(
      projection.references.map(({ key, mentioned }) => [key, mentioned])
    ).toStrictEqual([
      ["r1", true],
      ["r2", false],
    ]);
    expect(
      sendText(projectEditorReferences(doc([paragraph(text("Hi"))], [])))
    ).toBe("Hi");
  });
});
