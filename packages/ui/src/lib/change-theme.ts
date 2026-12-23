import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";

import { readMotion } from "./motion";

let transitionFrame = 0;

/** Apply a synchronous theme update without interpolating component colors or shadows. */
export const changeTheme = (update: () => void) => {
  const root = document.documentElement;
  cancelAnimationFrame(transitionFrame);
  root.dataset.themeChanging = "";

  try {
    update();
  } finally {
    // Commit the new palette while transitions are disabled, including portal content.
    getComputedStyle(root).getPropertyValue("--background");
    transitionFrame = requestAnimationFrame(() => {
      transitionFrame = requestAnimationFrame(() => {
        delete root.dataset.themeChanging;
      });
    });
  }
};

type ThemeReveal = "circle" | "wipe";

type ThemeAnimation = ThemeReveal | "fade" | "none";

interface ThemeTransitionOptions {
  /** Custom keyframes animate the new root snapshot over the old one. */
  animation?: ThemeAnimation | Keyframe[];
  /** A circle starts at this element's center, or the viewport center by default. */
  origin?: Element;
  duration?: number;
  easing?: string;
}

let activeThemeTransition: ViewTransition | null = null;

const canAnimateTheme = () =>
  document.startViewTransition !== undefined &&
  CSS.supports("selector(:active-view-transition-type(erbium-theme))") &&
  !document.documentElement.matches(":active-view-transition") &&
  !prefersReducedMotion();

/**
 * Wait for a transition to finish. Until it does the page is unclickable and
 * clicks land on <html>, so end it on a click and pass that click to the origin
 * if it was over it.
 */
const finishOrCancel = async (transition: ViewTransition, origin?: Element) => {
  const onClick = ({ target, clientX, clientY }: MouseEvent) => {
    if (target !== document.documentElement) {
      return;
    }

    if (origin instanceof HTMLElement) {
      const { left, right, top, bottom } = origin.getBoundingClientRect();

      if (
        clientX >= left &&
        clientX <= right &&
        clientY >= top &&
        clientY <= bottom
      ) {
        // The transition is still active, so the change this makes is instant.
        origin.click();
      }
    }

    transition.skipTransition();
  };

  window.addEventListener("click", onClick);

  try {
    await transition.finished;
  } finally {
    window.removeEventListener("click", onClick);
  }
};

/** Apply a synchronous palette update inside a document view transition when available. */
const animateThemeChange = async (
  update: () => void,
  {
    animation = "fade",
    origin,
    duration = 350,
    easing = readMotion().ease.out,
  }: ThemeTransitionOptions = {}
) => {
  const interrupted = activeThemeTransition;
  activeThemeTransition = null;
  interrupted?.skipTransition();

  if (interrupted !== null || animation === "none" || !canAnimateTheme()) {
    changeTheme(update);

    return;
  }

  const root = document.documentElement;
  const bounds = origin?.getBoundingClientRect();
  const width = root.clientWidth;
  const height = root.clientHeight;

  const x = Math.max(
    0,
    Math.min(
      width,
      bounds === undefined ? width / 2 : bounds.x + bounds.width / 2
    )
  );

  const y = Math.max(
    0,
    Math.min(
      height,
      bounds === undefined ? height / 2 : bounds.y + bounds.height / 2
    )
  );

  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

  const keyframes = Array.isArray(animation)
    ? animation
    : {
        fade: [{ opacity: 0 }, { opacity: 1 }],
        circle: [
          { clipPath: `circle(0px at ${x}px ${y}px)` },
          { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
        ],
        wipe: [
          {
            clipPath:
              getComputedStyle(root).direction === "rtl"
                ? "inset(0 0 0 100%)"
                : "inset(0 100% 0 0)",
          },
          { clipPath: "inset(0)" },
        ],
      }[animation];

  const transition = document.startViewTransition({
    types: ["erbium-theme"],
    update: () => {
      // Skipping a transition still runs its callback. A newer request owns the palette.
      if (activeThemeTransition === transition) {
        changeTheme(update);
      }
    },
  });

  activeThemeTransition = transition;

  const playAnimation = async () => {
    try {
      await transition.ready;
      root.animate(keyframes, {
        duration,
        easing,
        pseudoElement: "::view-transition-new(root)",
      });
    } catch {
      transition.skipTransition();
    }
  };

  try {
    await Promise.all([
      finishOrCancel(transition, origin),
      transition.updateCallbackDone,
      playAnimation(),
    ]);
  } finally {
    if (activeThemeTransition === transition) {
      activeThemeTransition = null;
    }
  }
};

export { animateThemeChange };

export type { ThemeTransitionOptions };
