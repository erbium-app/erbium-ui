/** A sorted copy. Hermes, the engine of React Native, has no `toSorted`. */
const sorted = <T>(
  items: readonly T[],
  compare: (first: T, second: T) => number
): T[] =>
  // oxlint-disable-next-line unicorn/no-array-sort -- it sorts the copy.
  [...items].sort(compare);

export { sorted };
