import { Extension, Node } from "@tiptap/core";
import type { Editor, Extensions, NodeViewRenderer } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

import {
  editorReferenceText,
  readEditorReference,
  referenceNodeName,
} from "./core";
import type { EditorReference } from "./core";

interface EditorReferenceActivateDetails {
  editor: Editor;
  reference: EditorReference;
  /** The node's rendered element, if any. */
  element: HTMLElement | null;
}

interface EditorReferenceOptions {
  /** Draws each reference, usually a React node view. Defaults to its readable text. */
  nodeView?: NodeViewRenderer;
  /**
   * Enter on a selected reference calls this instead of sending or splitting the line.
   */
  onActivate?: (details: EditorReferenceActivateDetails) => void;
}

// Only the editor's own JSON can create a reference. Nothing parses one from HTML or Markdown,
// so pasted or dropped markup becomes plain text and cannot forge an identity.
const referenceAttributes = () => ({
  scope: { default: null, rendered: false },
  id: { default: null, rendered: false },
  kind: { default: null, rendered: false },
  label: { default: null, rendered: false },
});

const label = (attrs: ProseMirrorNode["attrs"] | undefined) =>
  editorReferenceText(readEditorReference(attrs)?.label);

const baseNode = Node.create({
  name: referenceNodeName,
  inline: true,
  group: "inline",
  atom: true,
  selectable: true,
  addAttributes: referenceAttributes,
  parseHTML: () => [],
  // Clipboard HTML and plain text carry the label alone.
  renderHTML: ({ node }) => ["span", {}, label(node.attrs)],
  renderText: ({ node }) => label(node.attrs),
  renderMarkdown: (node) => label(node.attrs),
});

const referenceNode = baseNode.extend<EditorReferenceOptions>({
  addOptions: () => ({}),
  addNodeView() {
    return this.options.nodeView ?? null;
  },
});

/** The same node, written as a marker the projection splits on. */
const projectionNode = (marker: string) =>
  baseNode.extend({ renderMarkdown: () => marker });

// Marks a change that must stay a separate Undo step from the edits around it.
const boundaryKey = new PluginKey("erbiumReferenceBoundary");

const hasModifier = (event: KeyboardEvent) =>
  event.shiftKey || event.altKey || event.metaKey || event.ctrlKey;

const isPlainEnter = (event: KeyboardEvent) =>
  event.key === "Enter" && !hasModifier(event);

// Structural check also works when the host and editor load separate ProseMirror copies.
const selectedReference = (view: EditorView) => {
  const { selection } = view.state;
  const node = selection.$from.nodeAfter;

  return "node" in selection && node?.type.name === referenceNodeName
    ? node
    : null;
};

const draftExtension = (onActivate: EditorReferenceOptions["onActivate"]) =>
  Extension.create({
    name: "referenceDraft",
    // Ahead of the composer's submit key, so Enter on a selected reference never sends.
    priority: 1200,
    addGlobalAttributes: () => [
      {
        types: ["doc"],
        attributes: {
          attachments: { default: [], rendered: false },
        },
      },
    ],
    addProseMirrorPlugins() {
      const { editor } = this;

      return [
        new Plugin({
          key: boundaryKey,
          // Close the group after such a change so the next edit cannot join its Undo step.
          appendTransaction: (transactions, _old, state) =>
            transactions.some((tr) => tr.getMeta(boundaryKey) === true)
              ? closeHistory(state.tr)
              : null,
          props: {
            handleKeyDown: (view, event) => {
              if (!isPlainEnter(event) || event.isComposing || view.composing) {
                return false;
              }

              const node = selectedReference(view);

              if (!node) {
                return false;
              }

              const reference = readEditorReference(node.attrs);

              if (onActivate && reference && !event.repeat) {
                const element = view.nodeDOM(view.state.selection.from);
                onActivate({
                  editor,
                  reference,
                  element: element instanceof HTMLElement ? element : null,
                });
              }

              // Never fall through to submission, even if the preview is unavailable.
              return true;
            },
          },
        }),
      ];
    },
  });

/**
 * The opt-in inline reference: an atomic node holding a scoped identity, and a draft attribute
 * listing attached resources. Add it to the composer preset's `extensions`.
 */
const createEditorReferenceExtensions = ({
  nodeView,
  onActivate,
}: EditorReferenceOptions = {}): Extensions => [
  referenceNode.configure({ nodeView, onActivate }),
  draftExtension(onActivate),
];

export { boundaryKey, createEditorReferenceExtensions, projectionNode };

export type { EditorReferenceActivateDetails, EditorReferenceOptions };
