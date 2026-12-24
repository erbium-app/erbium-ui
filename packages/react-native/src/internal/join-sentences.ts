const ending = /[.!?…؟。]$/u;

/** Joins texts for a screen reader, with a pause between those that do not end in one. */
const joinSentences = (texts: readonly (string | null | undefined)[]) =>
  // oxlint-disable-next-line anti-slop/no-array-filter-map, react-doctor/js-combine-iterations -- two or three short strings.
  texts
    .filter((text) => text !== null && text !== undefined && text !== "")
    .map((text, index, all) =>
      index === all.length - 1 || ending.test(text ?? "") ? text : `${text}.`
    )
    .join(" ");

export { joinSentences };
