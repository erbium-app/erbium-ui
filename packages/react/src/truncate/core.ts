/** How much of a file name's end `splitMiddle` keeps before its extension. */
const NAME_TAIL = 5;

/** How much of any other text's end `splitMiddle` keeps. */
const DEFAULT_END = 8;

/**
 * Lines can stand a pixel taller than their box, as when a face's ascent and descent exceed
 * the line height, without any text being cut off.
 */
const HEIGHT_TOLERANCE = 1;

/** A trailing extension such as `.pdf` or `.tar`, after at least one character of name. */
const EXTENSION = /.\.[\p{L}\p{N}]{1,5}$/u;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** What `isTruncated` reads from an element. Plain numbers, so it runs without a document. */
interface TruncationMetrics {
  clientWidth: number;
  scrollWidth: number;
  clientHeight: number;
  scrollHeight: number;
  /** Whether the text wraps. Single-line text (`white-space: nowrap`) is cut only across. */
  wraps: boolean;
}

/** Whether an element's text runs past its box, so some of it is hidden. */
const isTruncated = ({
  clientHeight,
  clientWidth,
  scrollHeight,
  scrollWidth,
  wraps,
}: TruncationMetrics) =>
  scrollWidth > clientWidth ||
  (wraps && scrollHeight - clientHeight > HEIGHT_TOLERANCE);

interface SplitMiddleOptions {
  /**
   * How many characters (graphemes) the end keeps. Defaults to a file name's extension and the
   * 5 characters before it, or the last 8 characters of other text. Never more than half.
   */
  end?: number | undefined;
}

/** The two halves of a middle-truncated text. Joined, they are the text. */
interface MiddleParts {
  /** The part that shrinks and truncates. */
  start: string;
  /** The part that always shows. */
  end: string;
}

/** The default number of graphemes the end keeps. */
const defaultEnd = (text: string) => {
  const extension = EXTENSION.exec(text)?.[0];

  if (extension === undefined) {
    return DEFAULT_END;
  }

  // The match starts with the name's last character and the dot: the end keeps the dot, the
  // extension, and `NAME_TAIL` characters of the name.
  return [...graphemes.segment(extension.slice(2))].length + 1 + NAME_TAIL;
};

/**
 * Splits text for a middle ellipsis: `quarterly-report-final.pdf` keeps `final.pdf` and
 * truncates `quarterly-report-`. Splits between graphemes, so emoji and accented letters stay
 * whole. The end keeps at most half the text, so the start always has something to cut.
 */
const splitMiddle = (
  text: string,
  { end = defaultEnd(text) }: SplitMiddleOptions = {}
): MiddleParts => {
  const segments = [...graphemes.segment(text)];

  const kept = Math.min(
    Math.max(Math.floor(end), 0),
    Math.floor(segments.length / 2)
  );

  const boundary = segments[segments.length - kept]?.index ?? text.length;

  return { end: text.slice(boundary), start: text.slice(0, boundary) };
};

export { isTruncated, splitMiddle };

export type { MiddleParts, SplitMiddleOptions, TruncationMetrics };
