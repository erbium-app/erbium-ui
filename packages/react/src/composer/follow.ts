import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorState, Transaction } from "@tiptap/pm/state";

import {
  editorReferenceKey,
  readEditorReference,
  referenceNodeName,
} from "#editor/reference/core";
import type { EditorReference } from "#editor/reference/core";

/** A reference the host placed in the draft, and where it is now. */
interface Followed {
  key: string;
  position: number;
}

interface FollowState {
  followed: readonly Followed[];
  /** Keys the reader removed. They stay out until the host passes a different list. */
  dismissed: ReadonlySet<string>;
  /** The host's list the dismissals belong to. */
  listed: string;
}

/** Changes made for the host, which the reader did not type. */
interface FollowChange {
  followed: readonly Followed[];
  listed?: string;
}

const followKey = new PluginKey<FollowState>("composerFollow");

// Only followReferences sets the meta, but a meta value is untyped.
const isFollowChange = (value: unknown): value is FollowChange =>
  typeof value === "object" && value !== null && "followed" in value;

const empty: FollowState = { followed: [], dismissed: new Set(), listed: "" };

const keyAt = (doc: ProseMirrorNode, position: number) => {
  const node = doc.nodeAt(position);

  const reference =
    node?.type.name === referenceNodeName
      ? readEditorReference(node.attrs)
      : null;

  return reference ? editorReferenceKey(reference) : null;
};

/*
 * Keeps track of the references the host placed. One the reader deletes is dismissed: the host
 * does not put it back until its list changes. Each is a single node, so a deletion that covers
 * it removes it from the map.
 */
const followPlugin = () =>
  new Plugin<FollowState>({
    key: followKey,
    state: {
      init: () => empty,
      apply(tr: Transaction, state) {
        const change: unknown = tr.getMeta(followKey);

        if (isFollowChange(change)) {
          const reset =
            change.listed !== undefined && change.listed !== state.listed;

          return {
            followed: change.followed,
            dismissed: reset ? new Set() : state.dismissed,
            listed: change.listed ?? state.listed,
          };
        }

        if (!tr.docChanged || state.followed.length === 0) {
          return state;
        }

        const followed: Followed[] = [];
        const dismissed = new Set(state.dismissed);

        for (const item of state.followed) {
          const mapped = tr.mapping.mapResult(item.position, 1);

          if (!mapped.deleted && keyAt(tr.doc, mapped.pos) === item.key) {
            followed.push({ key: item.key, position: mapped.pos });
          } else {
            dismissed.add(item.key);
          }
        }

        return { ...state, followed, dismissed };
      },
    },
  });

const followState = (state: EditorState) => followKey.getState(state) ?? empty;

/** Where the host's references are, so sendability can leave them out. */
const followedPositions = (state: EditorState) =>
  new Set(followState(state).followed.map((item) => item.position));

// The first place in the draft that takes a reference: the start of its first paragraph.
const startOf = (doc: ProseMirrorNode, type: ProseMirrorNode["type"]) => {
  const first = doc.firstChild;

  return first?.isTextblock === true &&
    first.contentMatchAt(0).matchType(type) !== null
    ? 1
    : null;
};

const spaceAfter = (doc: ProseMirrorNode, position: number) => {
  const next = doc.resolve(position).nodeAfter;

  return next?.isText === true && next.text?.startsWith(" ") === true ? 1 : 0;
};

/**
 * Makes the host's references the draft's leading references, each followed by a space. Ones it
 * no longer passes leave with their space; a new one takes the place of the one it replaces, as
 * when a lightbox pages, or else goes at the start. None of it enters Undo, so Undo never brings
 * back an image the host let go.
 */
const followReferences = (
  editor: Editor,
  references: readonly EditorReference[]
) => {
  const type = editor.schema.nodes[referenceNodeName];

  if (!type || editor.isDestroyed) {
    return;
  }

  const { state } = editor;
  const current = followState(state);
  const listed = references.map(editorReferenceKey).join("\n");
  const dismissed = listed === current.listed ? current.dismissed : new Set();

  const wanted = references.filter(
    (reference) => !dismissed.has(editorReferenceKey(reference))
  );

  const wantedKeys = new Set(wanted.map(editorReferenceKey));
  const { tr } = state;
  // Positions in the document after the step that made them, mapped to the end on return.
  const marks: { position: number; step: number; key: string }[] = [];
  const freed: { position: number; step: number }[] = [];

  // Leaving references go from the end, so the positions before them stay put.
  for (const item of current.followed.toSorted(
    (a, b) => b.position - a.position
  )) {
    if (wantedKeys.has(item.key)) {
      marks.push({ ...item, step: 0 });
      continue;
    }

    const from = tr.mapping.map(item.position);
    tr.delete(from, from + 1 + spaceAfter(tr.doc, from + 1));
    freed.push({ position: from, step: tr.steps.length });
  }

  const present = new Set(marks.map((item) => item.key));
  let cursor: number | null = null;

  const placeable = wanted.filter(
    (reference) => !present.has(editorReferenceKey(reference))
  );

  for (const reference of placeable) {
    const slot = freed.pop();
    let at: number | null;

    if (slot) {
      at = tr.mapping.slice(slot.step).mapResult(slot.position, -1).pos;
    } else {
      cursor ??= startOf(tr.doc, type);
      at = cursor;
    }

    if (at !== null) {
      tr.insert(at, [type.create(reference), state.schema.text(" ")]);
      marks.push({
        position: at,
        step: tr.steps.length,
        key: editorReferenceKey(reference),
      });

      if (!slot) {
        cursor = at + 2;
      }
    }
  }

  const followed: Followed[] = [];

  for (const { position, step, key } of marks) {
    const mapped = tr.mapping
      .slice(step)
      .mapResult(position, step === 0 ? 1 : -1).pos;

    if (keyAt(tr.doc, mapped) === key) {
      followed.push({ key, position: mapped });
    }
  }

  if (
    tr.docChanged ||
    followed.length !== current.followed.length ||
    listed !== current.listed
  ) {
    tr.setMeta("addToHistory", false);
    tr.setMeta(followKey, { followed, listed } satisfies FollowChange);
    editor.view.dispatch(tr);
  }
};

/**
 * The draft without the host's references and the space after each, as a reader's own draft:
 * what is stored, and what decides whether the draft is empty.
 */
const ownDraft = (state: EditorState) => {
  const { tr } = state;

  for (const { position } of followState(state).followed.toSorted(
    (a, b) => b.position - a.position
  )) {
    tr.delete(position, position + 1 + spaceAfter(tr.doc, position + 1));
  }

  return tr.doc;
};

/** Whether a transaction only follows the host, which is no edit of the reader's. */
const isFollowTransaction = (tr: Transaction) =>
  isFollowChange(tr.getMeta(followKey));

/** Tracks the references the host places in the draft. */
const followExtension = Extension.create({
  name: "composerFollow",
  addProseMirrorPlugins: () => [followPlugin()],
});

export {
  followExtension,
  followReferences,
  followedPositions,
  isFollowTransaction,
  ownDraft,
};
