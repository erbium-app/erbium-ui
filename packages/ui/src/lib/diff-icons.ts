import { iconDefinitions } from "@erbium-ui/icons";
import type { IconName } from "@erbium-ui/icons";
import { spriteSheets } from "@erbium-ui/icons/sprite";

// Pierre draws its controls from a sprite inside the shadow root. Point the
// icons Erbium renders at the shared set so a diff matches the rest of the UI.
const replacements = new Map<string, IconName>([
  ["diffs-icon-expand", "chevron-down"],
  ["diffs-icon-expand-all", "unfold-more"],
  ["diffs-icon-plus", "plus"],
]);

const markup = `<svg data-icon-sprite data-erbium-icons aria-hidden="true" width="0" height="0">${[
  ...replacements.values(),
]
  .map((name) => {
    const match = new RegExp(
      `<symbol[^>]*\\sid="${iconDefinitions[name].id}"[\\s\\S]*?</symbol>`,
      "u"
    ).exec(spriteSheets.ui);

    return match?.[0] ?? "";
  })
  .join("")}</svg>`;

const applyDiffIcons = (host: HTMLElement) => {
  const root = host.shadowRoot;

  if (!root) {
    return;
  }

  if (!root.querySelector("[data-erbium-icons]")) {
    const template = document.createElement("template");
    // oxlint-disable-next-line github/no-inner-html -- the markup comes from the bundled icon sprite, never from input.
    template.innerHTML = markup;
    root.prepend(template.content);
  }

  for (const use of root.querySelectorAll("use")) {
    const name = replacements.get(
      use.getAttribute("href")?.replace(/^#/u, "") ?? ""
    );

    if (name) {
      use.setAttribute("href", `#${iconDefinitions[name].id}`);
    }
  }
};

export { applyDiffIcons };
