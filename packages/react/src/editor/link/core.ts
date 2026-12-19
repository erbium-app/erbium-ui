import { getMarkRange } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import type { EditorState } from "@tiptap/pm/state";
import type { Mapping } from "@tiptap/pm/transform";

import { isEditorEditable } from "#editor/core";
import { mapEditorRange } from "#editor/map-range";

/** The text a link form edits, captured when the form opens. */
interface LinkTarget {
  from: number;
  to: number;
  /** The selection to restore after the change. */
  anchor: number;
  head: number;
  /** The first link's URL in the range, or an empty string. */
  href: string;
  /** Whether the range already contains a link. */
  linked: boolean;
}

const schemePattern = /^[a-z][a-z\d+.-]*:/iu;
const relativePattern = /^[/#?.]/u;
const hostPattern = /^[^\s/:?#]+\.[^\s/:?#]+/u;

// `localhost:3000` or `example.com:8080/x`, which would otherwise read as a scheme.
const hostPortPattern = /^(?<host>[^\s/:?#@]+):\d+(?:[/?#]|$)/u;
const emailPattern = /^[^\s/:?#@]+@(?<domain>[^\s/:?#@]+)$/u;

// A dotted name or `localhost`, so `tel:5551234` keeps its scheme.
const isHostName = (name: string | undefined) =>
  name !== undefined &&
  (name.includes(".") || name.toLowerCase() === "localhost");

/**
 * Turns typed text into a link URL, adding `https://` to a bare host or `host:port` and `mailto:`
 * to a bare email address. Returns null for empty text or text with spaces. The Link extension
 * still checks the protocol when the link is set.
 */
const normalizeLinkHref = (input: string) => {
  const value = input.trim();

  if (value === "" || /\s/u.test(value)) {
    return null;
  }

  if (isHostName(hostPortPattern.exec(value)?.groups?.host)) {
    return `https://${value}`;
  }

  if (schemePattern.test(value) || relativePattern.test(value)) {
    return value;
  }

  if (emailPattern.exec(value)?.groups?.domain?.includes(".") === true) {
    return `mailto:${value}`;
  }

  return hostPattern.test(value) ? `https://${value}` : null;
};

/** The selected text, or the whole link around a caret. Null when no link can be edited. */
const getLinkTarget = (state: EditorState): LinkTarget | null => {
  const type = state.schema.marks.link;
  const { selection, doc } = state;

  if (!type || !(selection instanceof TextSelection)) {
    return null;
  }

  const { anchor, head, from, to, empty, $from } = selection;

  if (empty) {
    const range = getMarkRange($from, type);

    if (!range) {
      return null;
    }

    const mark = doc
      .nodeAt(range.from)
      ?.marks.find((item) => item.type === type);

    return {
      ...range,
      anchor,
      head,
      href: String(mark?.attrs.href ?? ""),
      linked: true,
    };
  }

  if (doc.textBetween(from, to).length === 0) {
    return null;
  }

  let href = "";

  doc.nodesBetween(from, to, (node) => {
    const mark = node.marks.find((item) => item.type === type);

    if (mark && href === "") {
      href = String(mark.attrs.href ?? "");
    }
  });

  return {
    from,
    to,
    anchor,
    head,
    href,
    linked: doc.rangeHasMark(from, to, type),
  };
};

/** Whether the selection can receive or edit a link. */
const canEditLink = (editor: Editor | null) =>
  isEditorEditable(editor) &&
  getLinkTarget(editor.state) !== null &&
  editor.can().setMark("link");

/** Maps a target through a change, or returns null when its text is gone. */
const mapLinkTarget = (target: LinkTarget, mapping: Mapping) => {
  const range = mapEditorRange(target, mapping);

  return range
    ? {
        ...target,
        ...range,
        anchor: mapping.map(target.anchor),
        head: mapping.map(target.head),
      }
    : null;
};

const restoreSelection = (target: LinkTarget) => ({
  from: target.anchor,
  to: target.head,
});

/** Links the target text in one transaction. Returns false when the URL is not allowed. */
const applyLink = (editor: Editor, target: LinkTarget, input: string) => {
  const href = normalizeLinkHref(input);

  if (href === null || !isEditorEditable(editor)) {
    return false;
  }

  return editor
    .chain()
    .focus()
    .setTextSelection({ from: target.from, to: target.to })
    .setLink({ href })
    .setTextSelection(restoreSelection(target))
    .run();
};

/** Removes links from the target and keeps its text. */
const removeLink = (editor: Editor, target: LinkTarget) =>
  isEditorEditable(editor) &&
  editor
    .chain()
    .focus()
    .setTextSelection({ from: target.from, to: target.to })
    .unsetLink()
    .setTextSelection(restoreSelection(target))
    .setMeta("preventAutolink", true)
    .run();

export {
  applyLink,
  canEditLink,
  getLinkTarget,
  mapLinkTarget,
  normalizeLinkHref,
  removeLink,
};

export type { LinkTarget };
