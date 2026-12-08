import { posToDOMRect } from "@tiptap/core";
import type { Editor, EditorEvents } from "@tiptap/core";
import { NodeSelection, Plugin, PluginKey } from "@tiptap/pm/state";
import type { Selection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { useMemo } from "react";

import { createSelectionAnchor } from "../../selection-popover/core";
import type { SelectionAnchor } from "../../selection-popover/core";
import {
  createSelectionStore,
  inactiveSnapshot,
} from "../../selection-popover/source";
import type {
  SelectionAnchors,
  SelectionSource,
} from "../../selection-popover/source";
import { isEditorEditable } from "../core";
import { isSelectionActionable } from "./core";

/** Marks text a panel holds while focus is in the panel. Style it with `[data-selection-held]`. */
const HELD_ATTRIBUTE = "data-selection-held";

// Paints the held selection as a decoration, mapped through edits until it is released.
const createHeldPlugin = (key: PluginKey<DecorationSet>) =>
  new Plugin<DecorationSet>({
    key,
    state: {
      init: () => DecorationSet.empty,
      apply: (tr, set) => {
        const meta: unknown = tr.getMeta(key);

        if (meta === "release") {
          return DecorationSet.empty;
        }

        if (meta === "hold") {
          const { selection, doc } = tr;
          const attrs = { [HELD_ATTRIBUTE]: "" };

          const decoration =
            selection instanceof NodeSelection
              ? Decoration.node(selection.from, selection.to, attrs)
              : Decoration.inline(selection.from, selection.to, attrs);

          return DecorationSet.create(doc, [decoration]);
        }

        // oxlint-disable-next-line unicorn/no-array-method-this-argument -- DecorationSet.map takes a mapping and a document, not a callback.
        return set.map(tr.mapping, tr.doc);
      },
    },
    props: {
      decorations: (state) => key.getState(state),
    },
  });

// The editing element, or null before the editor is mounted: Tiptap's placeholder view throws.
const domOf = (editor: Editor): HTMLElement | null => {
  try {
    return editor.view.dom;
  } catch {
    return null;
  }
};

// The live selection's rectangles, read when the positioner measures.
const measureSelection = (editor: Editor) => {
  if (editor.isDestroyed) {
    return [];
  }

  const { view } = editor;
  const { selection } = editor.state;

  const selected =
    selection instanceof NodeSelection ? view.nodeDOM(selection.from) : null;

  return selected instanceof Element
    ? [selected.getBoundingClientRect()]
    : [posToDOMRect(view, selection.from, selection.to)];
};

// The top-level block that holds the end of the selection.
const blockOf = (editor: Editor): Element | null => {
  const { view } = editor;
  const { selection, doc } = editor.state;
  const $to = doc.resolve(selection.to);

  const block =
    $to.depth > 0 ? view.nodeDOM($to.before(1)) : view.nodeDOM(selection.from);

  return block instanceof Element ? block : null;
};

const anchorsOf = (editor: Editor, block: Element | null): SelectionAnchors => {
  const anchor: SelectionAnchor = createSelectionAnchor(
    () => measureSelection(editor),
    editor.view.dom
  );

  return { selection: anchor, block: block ?? anchor };
};

const createEditorSelectionSource = (
  editor: Editor | null
): SelectionSource => {
  const store = createSelectionStore();
  const key = new PluginKey<DecorationSet>("selectionPopoverHeld");

  let dismissed: Selection | null = null;
  let shown: Selection | null = null;
  let shownBlock: Element | null = null;
  let pointerDown = false;
  let held = false;

  const live = () => (editor !== null && !editor.isDestroyed ? editor : null);

  const close = () => {
    shown = null;
    shownBlock = null;
    store.publish(inactiveSnapshot);
  };

  // Whether a new selection may open: a released pointer in the focused editor. Programmatic
  // selections, such as a block menu selecting its block, stay closed.
  const mayOpen = (current: Editor) =>
    !pointerDown &&
    (store.getSnapshot().active ||
      (domOf(current) !== null && current.view.hasFocus()));

  const evaluate = () => {
    if (held) {
      return;
    }

    const current = live();

    const selection =
      current !== null &&
      isEditorEditable(current) &&
      isSelectionActionable(current.state)
        ? current.state.selection
        : null;

    if (selection === null || dismissed?.eq(selection) !== true) {
      dismissed = null;
    }

    if (
      current === null ||
      selection === null ||
      dismissed !== null ||
      !mayOpen(current)
    ) {
      close();
    } else {
      // New anchors make the positioner measure again, so they change only with the selection's
      // range or its block. Formatting keeps both, and the popover stays where it is, as Tiptap's
      // own menus do; layout changes still move it through the positioner's own tracking.
      const block = blockOf(current);

      if (shown?.eq(selection) !== true || block !== shownBlock) {
        shown = selection;
        shownBlock = block;
        store.publish({ active: true, anchors: anchorsOf(current, block) });
      }
    }
  };

  const setHeld = (meta: "hold" | "release") => {
    const current = live();

    current?.view.dispatch(current.state.tr.setMeta(key, meta));
  };

  const onTransaction = ({ transaction }: EditorEvents["transaction"]) => {
    if (transaction.docChanged || transaction.selectionSet) {
      evaluate();
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    const current = live();
    const target = event.target instanceof Node ? event.target : null;

    if (
      event.button === 0 &&
      current !== null &&
      domOf(current)?.contains(target) === true
    ) {
      pointerDown = true;
      evaluate();
    }
  };

  const onPointerUp = () => {
    if (pointerDown) {
      pointerDown = false;
      evaluate();
    }
  };

  const onDragStart = () => {
    dismissed = live()?.state.selection ?? null;
    store.publish(inactiveSnapshot);
  };

  return {
    connect: () => {
      const current = live();

      current?.registerPlugin(createHeldPlugin(key));
      current?.on("transaction", onTransaction);
      current?.on("focus", evaluate);
      current?.on("update", evaluate);
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("pointerup", onPointerUp);
      document.addEventListener("pointercancel", onPointerUp);
      document.addEventListener("dragstart", onDragStart);
      evaluate();

      return () => {
        current?.off("transaction", onTransaction);
        current?.off("focus", evaluate);
        current?.off("update", evaluate);
        current?.unregisterPlugin(key);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("pointerup", onPointerUp);
        document.removeEventListener("pointercancel", onPointerUp);
        document.removeEventListener("dragstart", onDragStart);
      };
    },
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    getElement: () => {
      const current = live();

      return current === null ? null : domOf(current);
    },
    hold: () => {
      held = true;
      setHeld("hold");
    },
    release: () => {
      held = false;
      setHeld("release");
      evaluate();
    },
    restore: () => {
      live()?.commands.focus();
    },
    dismiss: () => {
      dismissed = live()?.state.selection ?? null;
      store.publish(inactiveSnapshot);
    },
  };
};

/**
 * Follows an editor's selection for a selection popover: text, a selected node, or a caret in a
 * link. A selection opens once the pointer is released and while the editor has focus. Holding
 * marks the selected text with `data-selection-held` while a panel has focus.
 */
const useEditorSelectionSource = (editor: Editor | null): SelectionSource =>
  useMemo(() => createEditorSelectionSource(editor), [editor]);

export { useEditorSelectionSource };
