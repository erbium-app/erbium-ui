/** A random id. `getRandomValues` also works outside secure contexts, unlike `randomUUID`. */
export const createRandomId = () =>
  Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)), (part) =>
    part.toString(36)
  ).join("");
