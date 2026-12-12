/** Keep the popover closed while a primary press inside the source is changing the selection. */
export const createSelectionPointer = () => {
  let down = false;

  return {
    get down() {
      return down;
    },
    connect(
      getElement: () => Element | null,
      evaluate: () => void,
      signal: AbortSignal
    ) {
      down = false;

      const press = (event: PointerEvent) => {
        if (
          event.button === 0 &&
          event.target instanceof Node &&
          getElement()?.contains(event.target) === true
        ) {
          down = true;
          evaluate();
        }
      };

      const release = () => {
        if (down) {
          down = false;
          evaluate();
        }
      };

      document.addEventListener("pointerdown", press, {
        capture: true,
        signal,
      });
      document.addEventListener("pointerup", release, { signal });
      document.addEventListener("pointercancel", release, { signal });
    },
  };
};
