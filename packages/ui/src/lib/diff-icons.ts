import { iconHref, iconSymbolId } from "@erbium-ui/icons";
import type { IconName } from "@erbium-ui/icons";

// Pierre draws its controls from a sprite inside the shadow root. Point the
// icons Erbium renders at the shared set so a diff matches the rest of the UI.
const replacements = new Map<string, IconName>([
  ["diffs-icon-expand", "chevron-down"],
  ["diffs-icon-expand-all", "unfold-more"],
  ["diffs-icon-plus", "plus"],
]);

/** Copies symbols of the page's `IconSprite` into the root, which cannot see them itself. */
const adoptSymbols = (root: ShadowRoot) => {
  if (root.querySelector("[data-erbium-icons]")) {
    return;
  }

  const symbols = [...replacements.values()].flatMap((name) => {
    const symbol = document.querySelector(`#${iconSymbolId(name)}`);

    return symbol ? [symbol.cloneNode(true)] : [];
  });

  if (symbols.length === 0) {
    return;
  }

  const sprite = document.createElementNS("http://www.w3.org/2000/svg", "svg");

  sprite.dataset.erbiumIcons = "";
  sprite.setAttribute("aria-hidden", "true");
  sprite.setAttribute("width", "0");
  sprite.setAttribute("height", "0");
  sprite.append(...symbols);
  root.prepend(sprite);
};

const applyDiffIcons = (host: HTMLElement) => {
  const root = host.shadowRoot;

  if (!root) {
    return;
  }

  for (const use of root.querySelectorAll("use")) {
    const name = replacements.get(
      use.getAttribute("href")?.replace(/^#/u, "") ?? ""
    );

    if (!name) {
      continue;
    }

    const href = iconHref(name);

    // A sprite file reaches into a shadow root by itself.
    if (href.startsWith("#")) {
      adoptSymbols(root);
    }

    use.setAttribute("href", href);
  }
};

export { applyDiffIcons };
