import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { useRef } from "react";

interface SettingsAutosave<Value> {
  /** The value the form started with, so unchanged edits do not save. */
  initial: Value;
  /** Returns the valid, normalized value, or `undefined` while the form is invalid. */
  parse: (value: Value) => Value | undefined;
  save: (value: Value) => void;
  equal: (left: Value, right: Value) => boolean;
  wait?: number;
}

/**
 * Debounces saving a form after edits pause. Invalid values are skipped, so a half-written field
 * only shows its validation error, and a value equal to the last saved one does not save again.
 */
const useSettingsAutosave = <Value>({
  initial,
  parse,
  save,
  equal,
  wait = 500,
}: SettingsAutosave<Value>) => {
  const saved = useRef(initial);

  return useDebouncer(
    (value: Value) => {
      const next = parse(value);

      if (next === undefined || equal(next, saved.current)) {
        return;
      }

      saved.current = next;
      save(next);
    },
    { wait }
  );
};

export { useSettingsAutosave };
