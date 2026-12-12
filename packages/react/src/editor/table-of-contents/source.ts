import type { Editor, EditorEvents } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";
import { ReplaceStep } from "@tiptap/pm/transform";
import { useMemo } from "react";

import { isEditorEditable } from "#editor/core";
import type { TableOfContentsEntry } from "#table-of-contents/core";
import { scrollToElement } from "#table-of-contents/scroll";
import { createEntriesStore } from "#table-of-contents/source";
import type { TableOfContentsSource } from "#table-of-contents/source";

/** A heading's entry ID and where its text starts in the document. */
interface HeadingPosition {
  id: string;
  start: number;
}

// Enough for a preview, and short enough that typing further into a paragraph changes nothing.
const DESCRIPTION_LENGTH = 160;

interface DocumentHeadings {
  entries: TableOfContentsEntry[];
  /** Every heading, including empty ones, which have no entry. */
  positions: HeadingPosition[];
}

const readHeadings = (
  doc: Node,
  idAt: (start: number) => string
): DocumentHeadings => {
  const entries: TableOfContentsEntry[] = [];
  const positions: HeadingPosition[] = [];

  doc.descendants((node, pos, parent, index) => {
    if (node.type.name === "heading") {
      // Inside the node, so changing the heading's level keeps the position.
      const start = pos + 1;
      const id = idAt(start);
      const title = node.textContent.trim();
      positions.push({ id, start });

      if (title) {
        const next = parent?.maybeChild(index + 1);

        const text =
          next?.type.name === "paragraph" ? next.textContent.trim() : "";

        entries.push({
          depth: Number(node.attrs.level) || undefined,
          description: text.slice(0, DESCRIPTION_LENGTH) || undefined,
          id,
          title,
        });
      }
    }

    return !node.isTextblock;
  });

  return { entries, positions };
};

/** Where a heading's start ended up. It stays before text typed at it. */
const mapStart = (start: number, changes: readonly Transaction[]) => {
  let mapped = start;

  for (const { mapping } of changes) {
    // oxlint-disable-next-line unicorn/no-array-method-this-argument -- Mapping.map takes a position and a side, not a callback.
    mapped = mapping.map(mapped, -1);
  }

  return mapped;
};

// Typing in body text shifts later anchors but cannot change the outline.
// Fall back to a full read for structural changes and heading previews.
const editsBodyText = ({ before, steps }: Transaction) => {
  const [step] = steps;

  if (
    steps.length !== 1 ||
    !(step instanceof ReplaceStep) ||
    !step.slice.content.content.every((node) => node.isText)
  ) {
    return false;
  }

  const from = before.resolve(step.from);

  if (
    from.parent.type.name !== "paragraph" ||
    !from.sameParent(before.resolve(step.to))
  ) {
    return false;
  }

  return from.node(-1).maybeChild(from.index(-1) - 1)?.type.name !== "heading";
};

const createEditorHeadingsSource = (
  editor: Editor | null
): TableOfContentsSource => {
  let positions: HeadingPosition[] = [];
  let nextId = 0;
  let cancelScroll: (() => void) | null = null;

  const stopScroll = () => {
    cancelScroll?.();
    cancelScroll = null;
  };

  const live = () => (editor !== null && !editor.isDestroyed ? editor : null);

  /** Reads the document, keeping the ID of every heading still at its mapped position. */
  const read = (doc: Node) => {
    const ids = new Map<number, string>();

    for (const { id, start } of positions) {
      if (!ids.has(start)) {
        ids.set(start, id);
      }
    }

    const headings = readHeadings(doc, (start) => {
      nextId += 1;

      return ids.get(start) ?? `heading-${nextId}`;
    });

    ({ positions } = headings);

    return headings.entries;
  };

  const store = createEntriesStore((publish) => {
    const current = live();

    if (!current) {
      return stopScroll;
    }

    const onTransaction = ({
      appendedTransactions,
      transaction,
    }: EditorEvents["transaction"]) => {
      const changes = [transaction, ...appendedTransactions].filter(
        ({ docChanged }) => docChanged
      );

      if (changes.length === 0) {
        return;
      }

      positions = positions.map(({ id, start }) => ({
        id,
        start: mapStart(start, changes),
      }));

      if (!changes.every(editsBodyText)) {
        publish(read(current.state.doc));
      }
    };

    publish(read(current.state.doc));
    current.on("transaction", onTransaction);

    return () => {
      current.off("transaction", onTransaction);
      stopScroll();
    };
  });

  const startOf = (id: string) =>
    positions.find((heading) => heading.id === id)?.start;

  const getElement: TableOfContentsSource["getElement"] = (id) => {
    const start = startOf(id);

    if (start === undefined) {
      return null;
    }

    try {
      const element = live()?.view.nodeDOM(start - 1);

      return element instanceof HTMLElement ? element : null;
    } catch {
      // Tiptap's placeholder view throws until the editor is mounted.
      return null;
    }
  };

  return {
    ...store,
    getElement,
    navigate: (id, { instant }) => {
      const current = live();
      const element = getElement(id);
      const start = startOf(id);

      if (!current || !element || start === undefined) {
        return;
      }

      stopScroll();

      // The caret goes to the heading, so typing continues there. ProseMirror keeps the page
      // still while it takes focus.
      if (isEditorEditable(current)) {
        const { state, view } = current;

        view.dispatch(
          state.tr.setSelection(TextSelection.create(state.doc, start))
        );
        view.focus();
      }

      cancelScroll = scrollToElement(element, instant);
    },
  };
};

/**
 * A table of contents source for the headings in an editor's document. It reads the document and
 * follows its changes without writing to it, so headings get no `id` and nothing is added to the
 * stored content or the undo history. An entry keeps its ID while its heading is edited. Going to
 * an entry places the caret there, or only scrolls when the editor is read-only.
 */
const useEditorHeadingsSource = (
  editor: Editor | null
): TableOfContentsSource =>
  useMemo(() => createEditorHeadingsSource(editor), [editor]);

export { useEditorHeadingsSource };
