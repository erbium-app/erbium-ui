/*
 * React Native text inherits nothing from the views around it, and a view ignores text styles
 * without a word. So a component takes one `className`, as on the web, and this parts it: the text
 * classes go to the text and icons inside, the rest to the view.
 */

const textClass =
  /^(?:text|font|leading|tracking|decoration|underline-offset|line-clamp)-|^(?:italic|not-italic|underline|no-underline|line-through|uppercase|lowercase|capitalize|normal-case|tabular-nums|truncate)$/u;

interface SplitClasses {
  text: string;
  view: string;
}

const cache = new Map<string, SplitClasses>();

/** Parts classes for a view from classes for the text inside it. */
const splitTextClasses = (className: string): SplitClasses => {
  const known = cache.get(className);

  if (known !== undefined) {
    return known;
  }

  const text: string[] = [];
  const view: string[] = [];

  for (const token of className.split(/\s+/u)) {
    // The utility comes after any variants: `dark:text-error`.
    const utility = token.slice(token.lastIndexOf(":") + 1);
    (textClass.test(utility) ? text : view).push(token);
  }

  const split = { text: text.join(" "), view: view.join(" ") };
  cache.set(className, split);

  return split;
};

export { splitTextClasses };
