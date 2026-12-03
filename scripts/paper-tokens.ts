import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

import Color from "colorjs.io";
import { chromium } from "playwright";

type TokenType =
  | "breakpoint"
  | "color"
  | "fontFamily"
  | "fontSize"
  | "fontWeight"
  | "lineHeight"
  | "radius"
  | "spacing";

interface Probe {
  type: TokenType;
  name: string;
  description: string;
  property: string;
  expression?: string;
  className?: string;
  parentClass?: string;
  tag?: string;
  mobile?: boolean;
}

const styles = new URL("../packages/ui/src/styles/", import.meta.url);
const output = new URL("../design/", import.meta.url);

const requireUI = createRequire(
  new URL("../packages/ui/package.json", import.meta.url)
);

const themes = ["light", "dark"] as const;
const docsUrl = process.env.PAPER_DOCS_URL ?? "http://127.0.0.1:3001/";

const [themeCSS, surfaceCSS, sizingCSS, typographyCSS, tailwindCSS] =
  await Promise.all([
    readFile(new URL("theme.css", styles), "utf-8"),
    readFile(new URL("surfaces.css", styles), "utf-8"),
    readFile(new URL("sizing.css", styles), "utf-8"),
    readFile(new URL("typography.css", styles), "utf-8"),
    readFile(requireUI.resolve("tailwindcss/theme.css"), "utf-8"),
  ]);

const commentPattern = /\/\*[\s\S]*?\*\//gu;
const declarationPattern = /^ *(?<name>--[\w-]+):(?<value>[^;]+);/gmu;
const colorPattern = /^(?:oklch\(|color-mix\(|var\(|transparent$)/u;

const declarations = (css: string) => {
  const result = new Map<string, string>();

  for (const { groups } of css
    .replaceAll(commentPattern, "")
    .matchAll(declarationPattern)) {
    if (groups) {
      result.set(groups.name, groups.value.trim());
    }
  }

  return result;
};

const block = (css: string, selector: string) =>
  css.split(`${selector} {`)[1].split("\n}")[0];

const themeRoot = declarations(block(themeCSS, ":root"));
const themeDark = declarations(block(themeCSS, ".dark"));
const surfaceRoot = declarations(block(surfaceCSS, ":root"));
const surfaceDark = declarations(block(surfaceCSS, ".dark"));
const inlineTheme = declarations(block(themeCSS, "@theme inline"));
const tailwind = declarations(tailwindCSS);

const colorSources = new Map<string, string>();

for (const [name, value] of [
  ...themeRoot,
  ...themeDark,
  ...surfaceRoot,
  ...surfaceDark,
]) {
  if (
    !name.startsWith("--font-") &&
    !name.startsWith("--separator-") &&
    colorPattern.test(value)
  ) {
    colorSources.set(name.slice(2), `var(${name})`);
  }
}

for (const [name, expression] of inlineTheme) {
  if (name.startsWith("--color-")) {
    colorSources.set(name.slice(8), expression);

    // Keep the public name when it differs from its backing variable.
    if (expression === "var(--error-fill)" && name === "--color-fill-error") {
      colorSources.delete("error-fill");
    }
  }
}

colorSources.set("logo-body", "var(--logo-body)");

colorSources.set("logo-shadow", "var(--logo-shadow)");

const colorGroups = [
  ["primary", "link", "selection"],
  ["secondary"],
  ["accent", "ring", "focus-halo", "value-fill", "keycap"],
  ["error", "fill-error", "success", "warning", "info"],
  ["tag"],
  ["sidebar"],
  ["chart"],
];

const colorGroup = (role: string) =>
  colorGroups.findIndex((group) =>
    group.some((prefix) => role === prefix || role.startsWith(`${prefix}-`))
  );

const orderedColors = [...colorSources].toSorted(
  ([a], [b]) => colorGroup(a) - colorGroup(b)
);

const colorUses = new Map(
  Object.entries({
    background: "Page canvas",
    foreground: "Main text and icons",
    card: "Card background",
    popover: "Popover background",
    primary: "Primary action fill",
    secondary: "Secondary action fill",
    muted: "Subdued backgrounds",
    accent: "Hover fill for interactive rows",
    ring: "Keyboard focus outline",
    border: "Standard component border",
    input: "Input border",
    "overlay-backdrop": "Scrim behind modal overlays",
    "logo-body": "Erbium brand mark",
    "logo-shadow": "Shadow behind the Erbium brand mark",
  })
);

const colorDescription = (role: string) => {
  const label = role.replaceAll("-", " ");

  return (
    colorUses.get(role) ??
    (role.endsWith("-foreground")
      ? `Text and icons for ${label.slice(0, -11)}`
      : label)
  );
};

const colorProbes: Probe[] = orderedColors.map(([role, expression]) => ({
  type: "color",
  name: role,
  description: colorDescription(role),
  property: "background-color",
  expression,
}));

const probes: Probe[] = [];

for (const [name, defaultValue] of tailwind) {
  if (name.startsWith("--radius-") || name.startsWith("--breakpoint-")) {
    const radius = name.startsWith("--radius-");
    probes.push({
      name,
      type: radius ? "radius" : "breakpoint",
      description: radius
        ? `${name.slice(9)} corner radius`
        : `${name.slice(13)} minimum viewport width`,
      property: radius ? "border-top-left-radius" : "width",
      expression: inlineTheme.get(name) ?? `var(${name}, ${defaultValue})`,
    });
  }
}

const gapDescriptions = {
  joined: "Gap between parts of one control",
  tight: "Gap between an icon and label or a title and description",
  related: "Gap between items in one cluster",
  group: "Gap between groups",
  section: "Gap between sections",
  page: "Gap between page regions",
};

const controlHeights = {
  xs: "--control-height-embedded",
  sm: "--control-height-small",
  default: "--control-height",
  lg: "--control-height-large",
};

for (const [name, description] of Object.entries(gapDescriptions)) {
  probes.push({
    description,
    type: "spacing",
    name: `--spacing-${name}`,
    property: "width",
    expression: `var(--space-${name})`,
  });
}

for (const name of declarations(sizingCSS).keys()) {
  if (name.startsWith("--panel-padding") || name === "--choice-size") {
    probes.push({
      type: "spacing",
      name: `--spacing-${name.slice(2)}`,
      property: "width",
      expression: `var(${name})`,
      description:
        name === "--choice-size"
          ? "Checkbox and radio control size"
          : `${name.slice(2).replaceAll("-", " ")} for panel contents`,
    });
  }
}

for (const mobile of [false, true]) {
  for (const [size, variable] of Object.entries(controlHeights)) {
    probes.push({
      mobile,
      type: "spacing",
      name: `--spacing-control-${mobile ? "mobile-" : ""}${size}`,
      description: `${size} control height on ${mobile ? "mobile" : "desktop"}`,
      property: "width",
      expression: `var(${variable})`,
    });
  }
}

for (const [role, description] of [
  ["sans", "Cal Sans for Latin interface text"],
  ["mono", "Paper Mono for code and monospaced text"],
  ["arabic", "Vazirmatn for Arabic-script interface text"],
]) {
  probes.push({
    description,
    type: "fontFamily",
    name: `--font-family-${role}`,
    property: "font-family",
    expression: role === "mono" ? "var(--font-mono)" : "var(--font-sans)",
  });
}

const textDescriptions = new Map(
  Object.entries({
    display: "Page hero headings",
    title: "Page and dialog titles",
    subtitle: "Section headings",
    body: "Reading and interface text",
    caption: "Captions and descriptions",
    control: "Control labels",
    "control-sm": "Compact control labels",
    metadata: "Timestamps and hints",
    "code-block": "Code blocks and file views",
    "inline-code": "Code within body text",
    field: "Editable form fields",
    editable: "In-place editors that inherit their preview typography",
  })
);

const staticText = declarations(block(typographyCSS, "@theme static"));

const inlineCodeRole = "inline-code";

const textRoles = [
  ...staticText
    .keys()
    .map((name) => name.slice(7))
    .filter((name) => !name.includes("--")),
  "code-block",
  inlineCodeRole,
  "field",
  "editable",
];

for (const role of textRoles) {
  for (const [type, property] of [
    ["fontSize", "font-size"],
    ["lineHeight", "line-height"],
    ["fontWeight", "font-weight"],
  ] as const) {
    const suffix = property === "font-size" ? "" : `--${property}`;
    probes.push({
      type,
      property,
      name: `--${property}-${role}`,
      description: textDescriptions.get(role) ?? `Typography for ${role} text`,
      className: `text-${role}`,
      parentClass: role === inlineCodeRole ? "typeset text-body" : "text-body",
      tag: role === inlineCodeRole ? "code" : undefined,
      expression: staticText.has(`--text-${role}`)
        ? `var(--text-${role}${suffix})`
        : undefined,
    });
  }
}

const browser = await chromium.launch({
  channel: process.env.PAPER_CHROMIUM_CHANNEL,
});

const values = new Map<string, (string | number)[]>();

const captureTheme = async (theme: (typeof themes)[number]) => {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
  });

  const page = await context.newPage();
  await page.addInitScript((mode) => {
    localStorage.setItem("erbium-theme", mode);
  }, theme);
  const response = await page.goto(docsUrl);

  if (response === null || !response.ok()) {
    throw new Error(
      `Docs did not load at ${docsUrl}. Start it with vp run docs.`
    );
  }

  await page.waitForFunction(
    (mode) =>
      document.documentElement.classList.contains("dark") ===
        (mode === "dark") &&
      Boolean(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--surface-canvas"
        )
      ),
    theme
  );

  const capture = async (entries: Probe[]) => {
    const resolved = await page.evaluate((specs) => {
      const container = document.createElement("div");
      container.style.position = "fixed";
      container.style.visibility = "hidden";
      document.body.append(container);

      try {
        return specs.map(
          ({ name, property, expression, className, parentClass, tag }) => {
            container.className = parentClass ?? "";
            const probe = document.createElement(tag ?? "div");
            probe.className = className ?? "";

            if (expression !== undefined) {
              probe.style.setProperty(property, expression);
            }

            container.append(probe);
            const computed = getComputedStyle(probe);

            if (expression !== undefined && property === "background-color") {
              probe.style.setProperty("--paper-color-probe", expression);

              if (
                !CSS.supports(
                  "color",
                  computed.getPropertyValue("--paper-color-probe")
                )
              ) {
                throw new Error(`Invalid or missing CSS color for ${name}`);
              }
            }

            const value = computed.getPropertyValue(property);
            probe.remove();

            return value;
          }
        );
      } finally {
        container.remove();
      }
    }, entries);

    for (const [index, entry] of entries.entries()) {
      const raw = resolved[index];
      let value: string | number = raw;

      if (entry.type === "color") {
        value = new Color(raw).to("oklch").toString({ precision: 7 });
      } else if (entry.type === "fontWeight") {
        value = Number(raw);
      } else if (entry.type === "fontFamily") {
        const indexInStack = entry.name === "--font-family-sans" ? 1 : 0;
        value = raw.split(",")[indexInStack].trim().replaceAll('"', "");
      } else if (!raw.endsWith("px")) {
        throw new Error(`Expected a pixel value for ${entry.name}, got ${raw}`);
      }

      values.set(entry.name, [...(values.get(entry.name) ?? []), value]);
    }
  };

  await capture(
    theme === "light"
      ? [...colorProbes, ...probes.filter(({ mobile }) => mobile !== true)]
      : colorProbes
  );

  if (theme === "light") {
    await page.setViewportSize({ width: 375, height: 812 });
    await capture(probes.filter(({ mobile }) => mobile === true));
  }

  await context.close();
};

try {
  await captureTheme("light");
  await captureTheme("dark");
} finally {
  await browser.close();
}

const tokens = [...colorProbes, ...probes].flatMap<{
  type: TokenType;
  name: string;
  value: string | number;
  description: string;
}>(({ type, name, description }) => {
  const [light, dark] = values.get(name) ?? [];

  if (light === undefined || (type === "color" && dark === undefined)) {
    throw new Error(`Missing resolved token: ${name}`);
  }

  if (type !== "color") {
    return [{ type, name, description, value: light }];
  }

  const themed =
    themeDark.has(`--${name}`) ||
    surfaceDark.has(`--${name}`) ||
    name.startsWith("logo-") ||
    light !== dark;

  if (!themed) {
    return [{ type, description, name: `--color-${name}`, value: light }];
  }

  return themes.map((theme, index) => ({
    type,
    name: `--color-${theme}-${name}`,
    value: index === 0 ? light : (dark ?? light),
    description: `${description} in the ${theme} theme`,
  }));
});

await mkdir(output, { recursive: true });

await writeFile(
  new URL("paper-tokens.json", output),
  `${JSON.stringify(tokens, ["type", "name", "value", "description"], 2)}\n`
);
