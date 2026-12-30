import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group";
import { mergeProps } from "@base-ui/react/merge-props";
// oxlint-disable-next-line react-doctor/no-flush-sync -- drag select flushes each click, because a group with a parent checkbox computes the next value from the last render.
import { flushSync } from "react-dom";

import {
  checkboxClassName,
  checkboxIndicatorClassName,
} from "#classes/checkbox";
import { useDragSelect } from "#hooks/use-drag-select";
import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

import { CheckboxStateIcon } from "./stateful-icon";

const Checkbox = ({ className, ...props }: CheckboxPrimitive.Root.Props) => (
  <CheckboxPrimitive.Root
    data-slot="checkbox"
    {...skeletonBlock}
    data-choice=""
    className={cn(checkboxClassName, className)}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      data-slot="checkbox-indicator"
      keepMounted
      className={checkboxIndicatorClassName}
    >
      <CheckboxStateIcon />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
);

// Drag targets every checkbox except the `parent`, which follows its children.
const DRAGGABLE = '[data-slot="checkbox"]:not([data-parent])';

const checkboxesIn = (group: HTMLElement) => [
  ...group.querySelectorAll<HTMLElement>(DRAGGABLE),
];

const isEditable = (checkbox: HTMLElement) =>
  !Object.hasOwn(checkbox.dataset, "disabled") &&
  !Object.hasOwn(checkbox.dataset, "readonly");

const isChecked = (checkbox: HTMLElement) =>
  Object.hasOwn(checkbox.dataset, "checked");

// The row under the pointer is its closest ancestor holding exactly one checkbox,
// so labels, `Field`s, and plain wrappers all work as rows.
const checkboxAt = (target: Element, group: HTMLElement) => {
  for (
    let node: Element | null = target;
    node && node !== group;
    node = node.parentElement
  ) {
    const found = node.matches(DRAGGABLE)
      ? [node]
      : node.querySelectorAll(DRAGGABLE);

    if (found.length > 0) {
      const [only] = found;

      return found.length === 1 && only instanceof HTMLElement ? only : null;
    }
  }

  return null;
};

/** Shares one `value` array across checkboxes. Press a row and drag to set the rows it crosses. */
const CheckboxGroup = ({
  className,
  ...props
}: CheckboxGroupPrimitive.Props) => {
  const dragSelect = useDragSelect({
    getSelection: (group) => checkboxesIn(group).map(isChecked),
    resolve(target, group) {
      const checkbox = checkboxAt(target, group);

      if (!checkbox || !isEditable(checkbox)) {
        return null;
      }

      return {
        index: checkboxesIn(group).indexOf(checkbox),
        selected: isChecked(checkbox),
      };
    },
    selectRange({ start, end, selected }, initial, group) {
      for (const [index, checkbox] of checkboxesIn(group).entries()) {
        const inRange = index >= start && index <= end;
        const next = inRange ? selected : initial[index];

        if (isEditable(checkbox) && isChecked(checkbox) !== next) {
          // A real click keeps Base UI's value, form state, and callbacks in charge. Flush each one
          // because a group with a `parent` checkbox computes the next value from the last render.
          flushSync(() => {
            checkbox.click();
          });
        }
      }
    },
  });

  return (
    <CheckboxGroupPrimitive
      data-slot="checkbox-group"
      className={cn("flex flex-col gap-related", className)}
      {...mergeProps(dragSelect, props)}
    />
  );
};

export { Checkbox, CheckboxGroup };
