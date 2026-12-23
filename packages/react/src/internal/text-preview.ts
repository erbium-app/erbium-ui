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

export { essenceOf, mayBeText, readTextPreview, TEXT_PREVIEW_BYTES };
