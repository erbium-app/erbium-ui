const initializedRoots = new WeakSet<ShadowRoot>();

const expansionLabel = (button: HTMLElement) => {
  if (Object.hasOwn(button.dataset, "expandAllButton")) {
    return "Expand all unchanged lines";
  }

  if (Object.hasOwn(button.dataset, "expandUp")) {
    return "Expand unchanged lines above";
  }

  if (Object.hasOwn(button.dataset, "expandDown")) {
    return "Expand unchanged lines below";
  }

  return "Expand unchanged lines";
};

// Pierre 1.5 renders expansion controls as div[role=button]. Supply names,
// focusability, and native button keyboard behavior after each render.
const enhanceDiffAccessibility = (host: HTMLElement) => {
  const root = host.shadowRoot;

  if (!root) {
    return;
  }

  for (const button of root.querySelectorAll<HTMLElement>(
    "[data-expand-button]"
  )) {
    button.tabIndex = 0;
    button.setAttribute("aria-label", expansionLabel(button));
  }

  if (initializedRoots.has(root)) {
    return;
  }

  initializedRoots.add(root);
  root.addEventListener("keydown", (event) => {
    if (!(event instanceof KeyboardEvent)) {
      return;
    }

    const { target } = event;

    if (
      !(target instanceof HTMLElement) ||
      !target.matches("[data-expand-button]")
    ) {
      return;
    }

    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    target.click();
  });
};

export { enhanceDiffAccessibility };
