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

// Native elements that an Erbium component replaces. `scope` says where the raw tag is
// flagged:
// - "owner": everywhere except the component files in `owners`, which build it.
// - "primitives": outside packages/ui's components and blocks, which build these.
// - "apps": in the showcase and the apps, unless the element is a `render` prop's value.
/** @typedef {{ scope: "apps" | "owner" | "primitives", use: string, owners?: string[] }} NativeElement */

/** @type {Map<string, NativeElement>} */
const nativeElements = new Map(
  Object.entries({
    a: {
      scope: "apps",
      use: 'Link from "@erbium/ui/components/link" (`to`, or `to="." hash="…"` for an anchor on the page), or Button with `to` or `href` when it looks like a button. An anchor passed to another component\'s `render` prop is fine.',
    },
    button: {
      owners: [],
      scope: "owner",
      use: 'Button from "@erbium/ui/components/button". Where another component owns the look (a whole Bubble or Marker, a styled page button), render Base UI\'s headless Button from "@base-ui/react/button".',
    },
    fieldset: {
      scope: "primitives",
      use: 'FieldSet and FieldLegend from "@erbium/ui/components/field".',
    },
    form: {
      owners: ["packages/ui/src/components/form.tsx"],
      scope: "owner",
      use: 'Form from "@erbium/ui/components/form", which submits through TanStack Form and owns validation and the rejected-submit shake.',
    },
    input: {
      scope: "primitives",
      use: "Input, InputGroup, NumberField, PasswordInput, Checkbox, RadioGroup, Switch or Slider from @erbium/ui/components.",
    },
    kbd: {
      scope: "primitives",
      use: 'Kbd from "@erbium/ui/components/kbd".',
    },
    label: {
      owners: ["packages/ui/src/components/field.tsx"],
      scope: "owner",
      use: 'Field and FieldLabel from "@erbium/ui/components/field".',
    },
    legend: {
      scope: "primitives",
      use: 'FieldSet and FieldLegend from "@erbium/ui/components/field".',
    },
    pre: {
      scope: "primitives",
      use: 'CodeBlock from "@erbium/ui/blocks/code-block".',
    },
    select: {
      owners: ["packages/ui/src/components/select.tsx"],
      scope: "owner",
      use: 'Select from "@erbium/ui/components/select".',
    },
    table: {
      scope: "primitives",
      use: 'Table from "@erbium/ui/components/table", or DataTable for data.',
    },
    textarea: {
      scope: "primitives",
      use: 'Textarea from "@erbium/ui/components/textarea".',
    },
  })
);

const primitiveFiles = /(?:^|\/)packages\/ui\/src\/(?:components|blocks)\//u;

const appFiles = /(?:^|\/)(?:packages\/showcase|apps\/[^/]+)\/src\//u;

/**
 * Whether a JSX element is the value of a `render` prop, where another component owns its look.
 * @param {import("vite-plus/lint/plugins").ESTree.Node} node - A JSX opening element.
 * @returns {boolean} True for `render={<a />}`, also as a branch of a ternary or `&&`.
 */
const isRenderValue = (node) => {
  let container = node.parent?.parent;

  while (
    container?.type === "ConditionalExpression" ||
    container?.type === "LogicalExpression"
  ) {
    container = container.parent;
  }

  const attribute = container?.parent;

  return (
    container?.type === "JSXExpressionContainer" &&
    attribute?.type === "JSXAttribute" &&
    attribute.name.type === "JSXIdentifier" &&
    attribute.name.name === "render"
  );
};

/**
 * @param {NativeElement} element - The native tag's entry.
 * @param {string} filename - The linted file, with forward slashes.
 * @param {import("vite-plus/lint/plugins").ESTree.Node} node - Its opening element.
 * @returns {boolean} True when the raw tag is not allowed here.
 */
const flagsNative = (element, filename, node) => {
  if (element.scope === "owner") {
    return !(element.owners ?? []).some((owner) => filename.endsWith(owner));
  }

  if (element.scope === "primitives") {
    return !primitiveFiles.test(filename);
  }

  return appFiles.test(filename) && !isRenderValue(node);
};

const useComponent = defineRule({
  create(context) {
    const filename = context.filename.replaceAll("\\", "/");

    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier") {
          return;
        }

        const tag = node.name.name;
        const element = nativeElements.get(tag);

        if (element !== undefined && flagsNative(element, filename, node)) {
          context.report({
            data: { tag, use: element.use },
            messageId: "useComponent",
            node,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Build controls, links, forms and code from Erbium components, never the raw element.",
    },
    messages: {
      useComponent: "Replace the raw <{{tag}}> with {{use}}",
    },
    schema: [],
    type: "problem",
  },
});

// The part that labels a shortcut inside each control. It fits the control's size, padding and
// text, where a bare Kbd keeps the size it has in running text.
const shortcutParts = new Map([
  ["Button", "ButtonShortcut"],
  ["CommandItem", "CommandShortcut"],
  ["InputGroupButton", "ButtonShortcut"],
  ["MenuCheckboxItem", "MenuShortcut"],
  ["MenuItem", "MenuShortcut"],
  ["MenuLinkItem", "MenuShortcut"],
  ["MenuRadioItem", "MenuShortcut"],
  ["MenuSubTrigger", "MenuShortcut"],
]);

/**
 * The control an element draws: itself, or the one in its `render` prop, as in
 * `<TooltipTrigger render={<Button />}>`.
 * @param {import("vite-plus/lint/plugins").ESTree.JSXElement} element - A JSX element.
 * @returns {string | null} The control's name, when it has a shortcut part.
 */
const controlOf = ({ openingElement }) => {
  const { attributes, name } = openingElement;

  if (name.type === "JSXIdentifier" && shortcutParts.has(name.name)) {
    return name.name;
  }

  for (const attribute of attributes) {
    if (
      attribute.type === "JSXAttribute" &&
      attribute.name.name === "render" &&
      attribute.value?.type === "JSXExpressionContainer" &&
      attribute.value.expression.type === "JSXElement"
    ) {
      return controlOf(attribute.value.expression);
    }
  }

  return null;
};

/**
 * The control whose content a node is part of, through any wrapper, condition or list.
 * @param {import("vite-plus/lint/plugins").ESTree.Node} node - A JSX element.
 * @returns {string | null} The control's name. Another prop, such as a tooltip's text, is
 * not the control's content.
 */
const enclosingControl = (node) => {
  let { parent } = node;

  while (parent && parent.type !== "JSXAttribute") {
    const control = parent.type === "JSXElement" ? controlOf(parent) : null;

    if (control !== null) {
      return control;
    }

    ({ parent } = parent);
  }

  return null;
};

const useShortcutPart = defineRule({
  create: (context) => ({
    JSXElement(node) {
      const { name } = node.openingElement;

      if (name.type !== "JSXIdentifier" || name.name !== "Kbd") {
        return;
      }

      const control = enclosingControl(node);

      if (control !== null) {
        context.report({
          data: { control, part: shortcutParts.get(control) ?? "" },
          messageId: "useShortcut",
          node,
        });
      }
    },
  }),
  meta: {
    docs: {
      description: "Label a control's shortcut with the control's own part.",
    },
    messages: {
      useShortcut:
        "Kbd inside {{control}} is sized for running text. Use {{part}}, which fits the control.",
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
            'The copy icon belongs to CopyButton. Use CopyButton from "@erbium/ui/blocks/copy-button", which shows it before any label, or CopyMenuItem in a menu, or pick another icon for a different action.',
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
    "use-component": useComponent,
    "use-copy-button": useCopyButton,
    "use-shortcut-part": useShortcutPart,
    "use-slider": useSlider,
    "use-surface-elevation": useSurfaceElevation,
    "use-surface-invalid": useSurfaceInvalid,
  },
});
