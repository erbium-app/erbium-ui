import type { SelectionAnchor } from "./core";

/** Where a selection popover's views can anchor. */
interface SelectionAnchors {
  /** The selected text, or the selected node. */
  selection: SelectionAnchor;
  /**
   * The block that holds the end of the selection, for panels as wide as the content. An element,
   * so a positioner follows its size as it changes.
   */
  block: Element | SelectionAnchor;
}

/** What a source reports about its selection. Replaced, not mutated, when anything changes. */
interface SelectionSnapshot {
  /** Whether there is a selection the popover acts on. */
  active: boolean;
  /** Anchors for the current selection. New objects whenever the selection changes. */
  anchors: SelectionAnchors | null;
}

/**
 * A selection a popover follows, such as text in a container or an editor's selection. The source
 * decides when a selection counts and where it is; the popover decides what to show.
 */
interface SelectionSource {
  /** Starts following the selection. The root calls it while mounted; it returns the cleanup. */
  connect: () => () => void;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => SelectionSnapshot;
  /** The element holding the selectable content. Presses and focus inside it belong to the selection. */
  getElement: () => Element | null;
  /** Keeps the selection, and shows it, while focus works elsewhere, such as in a panel's field. */
  hold: () => void;
  /** Stops holding. The source reads the live selection again. */
  release: () => void;
  /** Puts the held selection back in the content. */
  restore: () => void;
  /** Hides the popover until the selection changes. */
  dismiss: () => void;
}

const inactiveSnapshot: SelectionSnapshot = { active: false, anchors: null };

/** The subscription half of a source: listeners and the current snapshot. */
const createSelectionStore = () => {
  const listeners = new Set<() => void>();
  let snapshot = inactiveSnapshot;

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    publish: (next: SelectionSnapshot) => {
      if (next === snapshot) {
        return;
      }

      snapshot = next;

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

export { createSelectionStore, inactiveSnapshot };

export type { SelectionAnchors, SelectionSnapshot, SelectionSource };
