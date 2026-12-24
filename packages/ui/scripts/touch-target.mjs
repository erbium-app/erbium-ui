// On coarse pointers `touch-target` (src/styles/sizing.css) draws the hit area
// with the element's ::after. Any other `after:` class lands on that same box:
// the calendar's today dot became a 44px circle over the day number.
//
// Shared by the `erbium-sizing/use-touch-target` lint rule, which reads one
// class string at a time, and by the tests, which read merged class names.

const whitespace = /\s+/u;

const touchTarget = /(?:^|:)!?touch-target!?$/u;

// `after:`, `data-x:after:` and `[&::after]:` style the element itself.
const ownAfter = /(?:^|:)(?:after|\[&::?after\]):/u;

// `*:after:` and `**:after:` style the element's children instead.
const childVariant = /(?:^|:)\*{1,2}:/u;

// What `touch-target` expects beside it: the same positioning, and the hit-area
// extension for fine pointers, which never applies together with the overlay.
const hitArea =
  /^(?:after:absolute|not-pointer-coarse:after:-inset(?:-[xyse])?-[^:]+)$/u;

/**
 * @param {string} classes - A space-separated class list.
 * @returns {string[]} The `after:` classes that collide with `touch-target`.
 */
export const touchTargetViolations = (classes) => {
  const tokens = classes.split(whitespace);

  return tokens.some((token) => touchTarget.test(token))
    ? tokens.filter(
        (token) =>
          ownAfter.test(token) &&
          !childVariant.test(token) &&
          !hitArea.test(token)
      )
    : [];
};
