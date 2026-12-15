import { useCallback, useMemo, useRef, useState } from "react";

import type { ReferencePreviewItem } from "./core";

const withTrigger =
  (trigger: Element, reference: ReferencePreviewItem) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) =>
    new Map(current).set(trigger, reference);

const withoutTrigger =
  (trigger: Element) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) => {
    const next = new Map(current);
    next.delete(trigger);

    return next;
  };

const useReferenceGallery = () => {
  const [triggers, setTriggers] = useState<
    ReadonlyMap<Element, ReferencePreviewItem>
  >(() => new Map());

  const register = useCallback(
    (trigger: Element, reference: ReferencePreviewItem) => {
      setTriggers(withTrigger(trigger, reference));

      return () => {
        setTriggers(withoutTrigger(trigger));
      };
    },
    []
  );

  const opener = useRef<Element | null>(null);
  const restoring = useRef<Element | null>(null);

  const focus = useMemo(
    () => ({
      track: (trigger: Element) => {
        opener.current = trigger;
      },
      onOpenChange: (open: boolean) => {
        restoring.current = open ? null : opener.current;
      },
      handOff: (trigger: HTMLElement) => {
        if (restoring.current === trigger) {
          restoring.current = null;
          trigger
            .closest<HTMLElement>("[contenteditable='true']")
            ?.focus({ preventScroll: true });
        }
      },
    }),
    []
  );

  return { register, triggers, focus };
};

export { useReferenceGallery };
