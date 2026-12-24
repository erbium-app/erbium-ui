import type * as React from "react";

/*
 * What every portal has put on screen. The two-step removal and the modal bookkeeping follow
 * PanelUI's portal and modal isolation stores (MIT, see NOTICE.md). Changed: one store does both,
 * so it also knows which open layers sit below a modal one, and layers have a fixed order.
 */

interface PortalLayer {
  key: string;
  node: React.ReactNode;
  /** Screen readers see nothing below a modal layer. */
  modal: boolean;
  /** Stays above every overlay and is never hidden: notifications. */
  topmost: boolean;
  /** Set for the frame between the owner closing and the content going. */
  leaving: boolean;
}

interface PortalSnapshot {
  layers: readonly PortalLayer[];
  /** The position of the last modal layer, or -1. */
  modalIndex: number;
}

type Schedule = (callback: () => void) => () => void;

const nextFrame: Schedule = (callback) => {
  const frame = requestAnimationFrame(callback);

  return () => {
    cancelAnimationFrame(frame);
  };
};

interface PortalStore {
  getSnapshot: () => PortalSnapshot;
  mount: (
    key: string,
    node: React.ReactNode,
    options?: { modal?: boolean; topmost?: boolean }
  ) => void;
  subscribe: (listener: () => void) => () => void;
  /**
   * Removes a layer a frame after it stops taking touches. Reanimated keeps a removed view on
   * screen for its exit animation, with the props it last had, so a backdrop on its way out would
   * otherwise swallow the next tap.
   */
  unmount: (key: string) => void;
}

const createPortalStore = (schedule: Schedule = nextFrame): PortalStore => {
  const layers = new Map<string, PortalLayer>();
  const pending = new Map<string, () => void>();
  const listeners = new Set<() => void>();
  let snapshot: PortalSnapshot = { layers: [], modalIndex: -1 };

  const emit = () => {
    const all = [...layers.values()];

    const ordered = [
      ...all.filter(({ topmost }) => !topmost),
      ...all.filter(({ topmost }) => topmost),
    ];

    snapshot = {
      layers: ordered,
      modalIndex: ordered.findLastIndex(
        ({ leaving, modal }) => modal && !leaving
      ),
    };

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    getSnapshot: () => snapshot,
    mount: (key, node, { modal = false, topmost = false } = {}) => {
      // Reopened within the frame: keep the layer rather than lose it to the pending removal.
      pending.get(key)?.();
      pending.delete(key);
      layers.set(key, { leaving: false, key, modal, node, topmost });
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    unmount: (key) => {
      const layer = layers.get(key);

      if (layer === undefined || layer.leaving) {
        return;
      }

      layers.set(key, { ...layer, leaving: true });
      emit();
      pending.set(
        key,
        schedule(() => {
          pending.delete(key);
          layers.delete(key);
          emit();
        })
      );
    },
  };
};

export { createPortalStore };

export type { PortalLayer, PortalSnapshot, PortalStore };
