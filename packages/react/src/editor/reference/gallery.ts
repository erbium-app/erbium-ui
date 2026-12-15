import { useCallback, useState } from "react";

import { editorReferenceKey as referenceKey } from "./core";
import type { EditorReference as ReferencePreviewItem } from "./core";

type ReferenceStatus =
  | "ready"
  | "loading"
  | "failed"
  | "unavailable"
  | "denied";

/**
 * What the host knows about a reference now. Only a `ready` resolution shows its image, so a
 * stale, revoked or failed preview never shows old media.
 */
interface ReferencePreviewResolution {
  status: ReferenceStatus;
  /** The current name, such as "Image 2". Falls back to the stored label. */
  label?: string;
  /** Where it comes from, such as "Attached" or "Earlier in chat". */
  source?: string;
  /** A preview-sized image. Not the original upload. */
  image?: { src: string; alt: string };
  /**
   * A larger image the lightbox loads when it opens, with its pixel size. Falls back to `image`.
   * Never fetched for the inline mention or the quick look.
   */
  full?: { src: string; width?: number; height?: number };
  /** Optional small thumbnail for the inline chip, separate from the preview image. */
  thumbnail?: string;
  /** Upload or processing progress from 0 to 1 while loading. */
  progress?: number;
}

type ReferencePreviewResolver = (
  reference: ReferencePreviewItem
) => ReferencePreviewResolution | undefined;

interface GalleryEntry {
  key: string;
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}

// Sorts triggers in document order. The position is a bit mask, so it needs a bitwise test.
const precedes = (a: Element, b: Element) => {
  if (a === b) {
    return 0;
  }

  // oxlint-disable-next-line eslint/no-bitwise, sonarjs/bitwise-operators -- compareDocumentPosition returns flags.
  return a.compareDocumentPosition(b) & a.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
};

const withTrigger =
  (trigger: Element, reference: ReferencePreviewItem) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) =>
    new Map(current).set(trigger, reference);

const withoutTrigger =
  (trigger: Element) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) => {
    const next = new Map(current);
    next.delete(trigger);

    return next;
  };

/**
 * Every distinct reference whose triggers are mounted, in document order. Repeated mentions and a
 * thumbnail of the same image share one slide. Only ready images join, plus the opened reference
 * so its state shows even when it has no image.
 */
const collectGallery = (
  triggers: ReadonlyMap<Element, ReferencePreviewItem>,
  opened: ReferencePreviewItem,
  resolve: (reference: ReferencePreviewItem) => ReferencePreviewResolution
) => {
  const openedKey = referenceKey(opened);
  const gallery: GalleryEntry[] = [];
  const seen = new Set<string>();

  for (const [, reference] of [...triggers].toSorted(([a], [b]) =>
    precedes(a, b)
  )) {
    const key = referenceKey(reference);
    const resolution = resolve(reference);

    const viewable =
      resolution.status === "ready" &&
      (resolution.full ?? resolution.image) !== undefined;

    if (!seen.has(key) && (viewable || key === openedKey)) {
      seen.add(key);
      gallery.push({ key, reference, resolution });
    }
  }

  if (!seen.has(openedKey)) {
    gallery.push({
      key: openedKey,
      reference: opened,
      resolution: resolve(opened),
    });
  }

  return gallery;
};

const useReferenceGallery = () => {
  const [triggers, setTriggers] = useState<
    ReadonlyMap<Element, ReferencePreviewItem>
  >(() => new Map());

  const register = useCallback(
    (trigger: Element, reference: ReferencePreviewItem) => {
      setTriggers(withTrigger(trigger, reference));

      return () => {
        setTriggers(withoutTrigger(trigger));
      };
    },
    []
  );

  return { register, triggers };
};

export { collectGallery, useReferenceGallery };

export type {
  GalleryEntry,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
};
