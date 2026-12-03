import { definePlugin, defineRule } from "vite-plus/lint/plugins";

import { classContext } from "./typography-lint.mjs";

const useSlider = defineRule({
  create: (context) => ({
    JSXOpeningElement(node) {
      if (node.name.type !== "JSXIdentifier" || node.name.name !== "input") {
        return;
      }

      for (const attribute of node.attributes) {
        if (
          attribute.type !== "JSXAttribute" ||
          attribute.name.type !== "JSXIdentifier" ||
          attribute.name.name !== "type"
        ) {
          continue;
        }

        const { value } = attribute;

        const inputType =
          value?.type === "JSXExpressionContainer" ? value.expression : value;

        if (inputType?.type === "Literal" && inputType.value === "range") {
          context.report({
            node,
            message:
              'Use Slider from "@erbium/ui/components/slider" for showcase range controls.',
          });
        }
      }
    },
  }),
  meta: {
    docs: { description: "Use the Erbium Slider for showcase range controls." },
    schema: [],
    type: "problem",
  },
});

const useButton = defineRule({
  create: (context) => ({
    JSXOpeningElement(node) {
      if (node.name.type === "JSXIdentifier" && node.name.name === "button") {
        context.report({
          node,
          message:
            'Use Button from "@erbium/ui/components/button". Where another component owns the look (a whole Bubble or Marker, a styled page button), render Base UI\'s headless Button from "@base-ui/react/button".',
        });
      }
    },
  }),
  meta: {
    docs: {
      description:
        "Build buttons from the Erbium Button or Base UI's Button, never a raw <button>.",
    },
    schema: [],
    type: "problem",
  },
});

const clipboardWriteMethods = new Set(["write", "writeText"]);

/**
 * Whether an `Icon` name can resolve to the copy icon, including through a
 * ternary or a logical fallback.
 * @param {import("vite-plus/lint/plugins").ESTree.Node | null | undefined} node - An attribute value.
 * @returns {boolean} True when any branch is the literal "copy".
 */
const namesCopyIcon = (node) => {
  if (node?.type === "JSXExpressionContainer") {
    return namesCopyIcon(node.expression);
  }

  if (node?.type === "ConditionalExpression") {
    return namesCopyIcon(node.consequent) || namesCopyIcon(node.alternate);
  }

  if (node?.type === "LogicalExpression") {
    return namesCopyIcon(node.left) || namesCopyIcon(node.right);
  }

  return node?.type === "Literal" && node.value === "copy";
};

/**
 * @param {import("vite-plus/lint/plugins").ESTree.Node} node - A member expression's object or property.
 * @param {string} name - The expected name.
 * @returns {boolean} True for `name` and for `anything.name`.
 */
const isNamed = (node, name) =>
  (node.type === "Identifier" && node.name === name) ||
  (node.type === "MemberExpression" && isNamed(node.property, name));

const useCopyButton = defineRule({
  create: (context) => ({
    CallExpression(node) {
      const { callee } = node;

      if (
        callee.type === "MemberExpression" &&
        callee.property.type === "Identifier" &&
        clipboardWriteMethods.has(callee.property.name) &&
        isNamed(callee.object, "clipboard")
      ) {
        context.report({
          node,
          message:
            'Use CopyButton from "@erbium/ui/blocks/copy-button", or useCopyToClipboard when there is no button. They handle pending, failure and announcements.',
        });
      }
    },
    JSXOpeningElement(node) {
      if (node.name.type !== "JSXIdentifier" || node.name.name !== "Icon") {
        return;
      }

      const copyIcon = node.attributes.some(
        (attribute) =>
          attribute.type === "JSXAttribute" &&
          attribute.name.name === "name" &&
          namesCopyIcon(attribute.value)
      );

      if (copyIcon) {
        context.report({
          node,
          message:
            'The copy icon belongs to CopyButton. Use CopyButton from "@erbium/ui/blocks/copy-button" (with CopyButtonIcon in labelled buttons and menu items), or pick another icon for a different action.',
        });
      }
    },
  }),
  meta: {
    docs: { description: "Route copy actions through the Erbium CopyButton." },
    schema: [],
    type: "problem",
  },
});

// A surface draws invalid as its error rim in both themes (surfaces.css), so a
// class list with a surface role never adds its own invalid border, ring, or
// outline. A surface whose invalid state lives on a child, its field, or a data
// attribute adds that variant to `surface-invalid` instead.
const surfaceRole = /(?:^|:)surface-(?!invalid\b)[\w-]+$/u;

const invalidPaint =
  /^(?<variants>(?:[^:\s]+:)*)!?(?:border|ring|outline)(?:-[^:\s]+)?!?$/u;

const negatedInvalid = /(?:^|:)not-[^:]*invalid[^:]*:/u;

/**
 * @param {string} classes - A space-separated class list.
 * @returns {string[]} Invalid-state paint that duplicates a surface's error rim.
 */
export const surfaceInvalidViolations = (classes) => {
  const tokens = classes.split(/\s+/u).filter(Boolean);

  if (!tokens.some((token) => surfaceRole.test(token))) {
    return [];
  }

  return tokens.filter((token) => {
    const variants = invalidPaint.exec(token)?.groups?.variants;

    return (
      variants !== undefined &&
      variants.includes("invalid") &&
      !negatedInvalid.test(variants)
    );
  });
};

const useSurfaceInvalid = defineRule({
  create(context) {
    /**
     * @param {import("vite-plus/lint/plugins").ESTree.Node} node - The node to report on.
     * @param {string} value - Its text: a class list.
     */
    const inspect = (node, value) => {
      if (!classContext(node, context)) {
        return;
      }

      for (const token of surfaceInvalidViolations(value)) {
        context.report({ data: { token }, messageId: "useRim", node });
      }
    };

    return {
      Literal(node) {
        if (node.value === String(node.value)) {
          inspect(node, node.value);
        }
      },
      TemplateElement(node) {
        inspect(node, node.value.raw);
      },
    };
  },
  meta: {
    docs: {
      description: "Leave a surface's invalid state to its error rim.",
    },
    messages: {
      useRim:
        '"{{token}}" repeats the invalid state a surface already draws as its error rim. Drop it; when the invalid flag sits on a child, the field, or a data attribute, use that variant with surface-invalid (has-aria-invalid:surface-invalid).',
    },
    schema: [],
    type: "problem",
  },
});

// Theme decisions live in theme.css and surfaces.css, where :root and .dark
// set each token once. A component that reaches for dark: is choosing a colour
// or opacity per theme by hand; give that choice a token instead.
const darkVariant = /(?:^|:)dark:/u;

/**
 * @param {string} classes - A space-separated class list.
 * @returns {string[]} The classes that apply only in the dark theme.
 */
export const themeVariantViolations = (classes) =>
  classes
    .split(/\s+/u)
    .filter((token) => token !== "" && darkVariant.test(token));

const noThemeVariant = defineRule({
  create(context) {
    /**
     * @param {import("vite-plus/lint/plugins").ESTree.Node} node - The node to report on.
     * @param {string} value - Its text: a class list.
     */
    const inspect = (node, value) => {
      if (!classContext(node, context)) {
        return;
      }

      for (const token of themeVariantViolations(value)) {
        context.report({ data: { token }, messageId: "useToken", node });
      }
    };

    return {
      Literal(node) {
        if (node.value === String(node.value)) {
          inspect(node, node.value);
        }
      },
      TemplateElement(node) {
        inspect(node, node.value.raw);
      },
    };
  },
  meta: {
    docs: {
      description: "Keep per-theme colours and opacities in theme tokens.",
    },
    messages: {
      useToken:
        '"{{token}}" makes a theme decision inside a component. Add or reuse a token in theme.css (set in :root and .dark) and use it without dark:.',
    },
    schema: [],
    type: "problem",
  },
});

// Elevation comes from a surface role (surfaces.css), which paints the rim,
// catchlight and drop shadows together. Tailwind's stock shadow scale replaces
// that whole box-shadow, so it erases the rim and lifts by a different light.
// Named shadow tokens (shadow-sidebar-outline), component variables
// (shadow-(--surface-elevation)) and shadow-none stay allowed.
const stockShadow =
  /(?:^|:)!?(?:inset-)?(?:drop-)?shadow(?:-(?:2xs|xs|sm|md|lg|xl|2xl))?!?$/u;

/**
 * @param {string} classes - A space-separated class list.
 * @returns {string[]} Stock Tailwind shadows that bypass the surface roles.
 */
export const stockShadowViolations = (classes) =>
  classes
    .split(/\s+/u)
    .filter((token) => token !== "" && stockShadow.test(token));

const useSurfaceElevation = defineRule({
  create(context) {
    /**
     * @param {import("vite-plus/lint/plugins").ESTree.Node} node - The node to report on.
     * @param {string} value - Its text: a class list.
     */
    const inspect = (node, value) => {
      if (!classContext(node, context)) {
        return;
      }

      for (const token of stockShadowViolations(value)) {
        context.report({ data: { token }, messageId: "useSurface", node });
      }
    };

    return {
      Literal(node) {
        if (node.value === String(node.value)) {
          inspect(node, node.value);
        }
      },
      TemplateElement(node) {
        inspect(node, node.value.raw);
      },
    };
  },
  meta: {
    docs: { description: "Take elevation from a surface role." },
    messages: {
      useSurface:
        '"{{token}}" is a stock Tailwind shadow, which replaces a surface\'s rim and catchlight. Give the element the surface role for its level instead (surface-control, surface-overlay, surface-modal, ...).',
    },
    schema: [],
    type: "problem",
  },
});

export default definePlugin({
  meta: { name: "erbium-controls" },
  rules: {
    "no-theme-variant": noThemeVariant,
    "use-button": useButton,
    "use-copy-button": useCopyButton,
    "use-slider": useSlider,
    "use-surface-elevation": useSurfaceElevation,
    "use-surface-invalid": useSurfaceInvalid,
  },
});
