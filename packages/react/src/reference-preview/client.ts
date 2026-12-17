import { useCallback, useState } from "react";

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

// A trigger inside an editor passes returning focus on to the text and its selection.
const finalFocus = ({ trigger }: { trigger: HTMLElement | null }) =>
  trigger?.closest<HTMLElement>("[contenteditable='true']") ?? true;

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

  return { register, triggers, finalFocus };
};

export { useReferenceGallery };
