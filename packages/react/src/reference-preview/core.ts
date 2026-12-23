import { essenceOf } from "#internal/text-preview";

/**
 * A resource the draft points at. `scope` and `id` together are its identity: the host issues
 * both, and the same `id` in another scope is a different resource. `kind` says what it is, such
 * as `"image"`. `label` is a readable fallback for copy, export and missing resources only; it
 * never identifies anything.
 */
interface ReferencePreviewItem {
  scope: string;
  id: string;
  kind: string;
  label: string;
}

/** The file behind a reference: where a viewer loads it from, and its media type. */
interface ReferenceFile {
  src: string;
  type: string;
}

/** A string that is equal for two references exactly when they name the same resource. */
const referenceKey = ({
  scope,
  id,
}: Pick<ReferencePreviewItem, "scope" | "id">) => JSON.stringify([scope, id]);

type ReferenceStatus =
  | "ready"
  | "loading"
  | "failed"
  | "unavailable"
  | "denied";

/**
 * What the host knows about a reference now. Its content shows as soon as the host gives it, also
 * while it uploads or after that failed. An `unavailable` or `denied` one never shows any.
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
  /** The start of a text file, shown in the quick look. */
  text?: string;
  /** The file itself, for a viewer of its type. Never loaded for the mention or the quick look. */
  file?: ReferenceFile;
  /** Optional small picture for chips and tiles. Without it, they draw the preview image. */
  thumbnail?: string;
  /** Upload or processing progress from 0 to 1 while loading. */
  progress?: number;
  /** Tries a failed upload again. Given, a failed reference offers Retry. */
  retry?: () => void;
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

/** Whether a resolution's image, text and file may show: not once it is gone or out of reach. */
const showsContent = ({ status }: Pick<ReferencePreviewResolution, "status">) =>
  status !== "unavailable" && status !== "denied";

const hasImage = (
  _reference: ReferencePreviewItem,
  { full, image }: ReferencePreviewResolution
) => (full ?? image) !== undefined;

/**
 * Every distinct reference whose triggers are mounted, in document order. Repeated mentions and a
 * thumbnail of the same image share one slide. Only references that show content and that
 * `isViewable` accepts join, by default those with an image, plus the opened one so its state
 * always shows.
 */
const collectGallery = (
  triggers: ReadonlyMap<Element, ReferencePreviewItem>,
  opened: ReferencePreviewItem,
  resolve: (reference: ReferencePreviewItem) => ReferencePreviewResolution,
  isViewable: (
    reference: ReferencePreviewItem,
    resolution: ReferencePreviewResolution
  ) => boolean = hasImage
) => {
  const openedKey = referenceKey(opened);
  const gallery: GalleryEntry[] = [];
  const seen = new Set<string>();

  for (const [, reference] of [...triggers].toSorted(([a], [b]) =>
    precedes(a, b)
  )) {
    const key = referenceKey(reference);

    if (seen.has(key)) {
      continue;
    }

    const resolution = resolve(reference);

    const viewable =
      showsContent(resolution) && isViewable(reference, resolution);

    if (viewable || key === openedKey) {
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

/**
 * What a map from media types to viewers holds for a type: its own entry, such as
 * `application/pdf`, else its family's, such as `text/*`.
 */
const matchMediaType = <Viewer>(
  viewers: Readonly<Record<string, Viewer>>,
  type: string
): Viewer | undefined => {
  const essence = essenceOf(type);
  const family = `${essence.split("/")[0] ?? ""}/*`;

  const key = [essence, family].find((name) => Object.hasOwn(viewers, name));

  return key === undefined ? undefined : viewers[key];
};

export { collectGallery, matchMediaType, referenceKey, showsContent };

export {
  isMarkdownText,
  readTextPreview,
  TEXT_PREVIEW_BYTES,
} from "#internal/text-preview";

export type {
  GalleryEntry,
  ReferenceFile,
  ReferencePreviewItem,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
};
