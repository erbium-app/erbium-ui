/** How much of a file a quick look reads: a few thousand lines, so most files are there whole. */
const TEXT_PREVIEW_BYTES = 128 * 1024;

// Structured text that is not `text/*`, such as `application/json` or `application/ld+json`.
const structuredText =
  /^application\/(?:[\w.-]+\+)?(?:json|xml|yaml|toml|sql|javascript|typescript)$/u;

/** A type without its parameters, such as `text/plain` for `text/plain;charset=utf-8`. */
const essenceOf = (type: string) =>
  (type.split(";")[0] ?? "").trim().toLowerCase();

/**
 * Whether a file may hold readable text. A browser gives many source files no type, so an empty
 * one may too, and `readTextPreview` decides from the bytes.
 */
const mayBeText = (type: string) => {
  const essence = essenceOf(type);

  return (
    essence === "" ||
    essence.startsWith("text/") ||
    structuredText.test(essence)
  );
};

/**
 * The start of a file as text, from its media type and its first bytes, or `null` when it is
 * empty or not text. Given more than `TEXT_PREVIEW_BYTES`, it cuts there and ends in an ellipsis.
 */
const readTextPreview = (type: string, bytes: Uint8Array) => {
  if (!mayBeText(type)) {
    return null;
  }

  // Streaming holds back a character cut in half at the end.
  const text = new TextDecoder().decode(bytes.subarray(0, TEXT_PREVIEW_BYTES), {
    stream: true,
  });

  if (text.trim() === "" || text.includes("\0")) {
    return null;
  }

  return bytes.length > TEXT_PREVIEW_BYTES ? `${text}…` : text;
};

// Marks that prose in Markdown has and that logs, code and configuration rarely do.
const strongMarks = [
  /^ {0,3}(?:`{3,}|~{3,})/mu,
  /^#{2,6} \S/mu,
  /\]\((?:https?:\/\/|\/|#)/u,
  /\*\*[^\s*](?:[^*\n]*[^\s*])?\*\*/u,
  /^\|?(?: *:?-{3,}:? *\|)+/mu,
];

// Marks it shares with them: a `#` comment, or a list in YAML.
const weakMarks = [/^# \S/mu, /^ {0,3}(?:[*-]|\d+\.) \S/mu, /^> \S/mu];

const countIn = (marks: readonly RegExp[], text: string) =>
  marks.filter((mark) => mark.test(text)).length;

/**
 * Whether a text file reads best rendered as Markdown: by its type or name, and for plain text,
 * such as a long paste, by the marks in it. Anything uncertain stays as it is written.
 */
const isMarkdownText = (
  text: string,
  { type, name = "" }: { type: string; name?: string }
) => {
  const essence = essenceOf(type);

  if (
    essence === "text/markdown" ||
    essence === "text/x-markdown" ||
    /\.(?:md|mdx|markdown)$/iu.test(name)
  ) {
    return true;
  }

  const strong = countIn(strongMarks, text);

  return (
    essence === "text/plain" &&
    strong > 0 &&
    strong + countIn(weakMarks, text) > 1
  );
};

export {
  essenceOf,
  isMarkdownText,
  mayBeText,
  readTextPreview,
  TEXT_PREVIEW_BYTES,
};
