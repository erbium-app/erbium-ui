import * as React from "react";

type TextControl = HTMLInputElement | HTMLTextAreaElement;

interface NormalizationProps {
  /** Format an edit before change handlers and Base UI read it. */
  normalize?: (value: string) => string;
}

type EditProps<T extends TextControl> = NormalizationProps &
  Pick<React.DOMAttributes<T>, "onCompositionStart" | "onCompositionEnd"> & {
    onChange?: React.ChangeEventHandler<T>;
  };

const applyEdit = (
  input: TextControl,
  normalize: (value: string) => string,
  commit = false
) => {
  const { value, selectionStart, selectionEnd, selectionDirection } = input;
  const next = normalize(value);

  if (next === value) {
    return;
  }

  if (commit) {
    // A composition can finish without a final change. Use a native edit so
    // React observes the committed value through the usual input event.
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(input),
      "value"
    )?.set?.call(input, next);
  } else {
    input.value = next;
  }

  if (selectionStart !== null && selectionEnd !== null) {
    const offset = (index: number) =>
      index === value.length
        ? next.length
        : normalize(value.slice(0, index)).length;

    input.setSelectionRange(
      offset(selectionStart),
      offset(selectionEnd),
      selectionDirection ?? "none"
    );
  }

  if (commit) {
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
};

const useNormalizedProps = <T extends TextControl, P extends EditProps<T>>({
  normalize,
  ...props
}: P) => {
  const composing = React.useRef(false);

  if (!normalize) {
    return props;
  }

  return {
    ...props,
    onChange(event: React.ChangeEvent<T>) {
      if (!composing.current) {
        applyEdit(event.currentTarget, normalize);
      }

      props.onChange?.(event);
    },
    onCompositionStart(event: React.CompositionEvent<T>) {
      composing.current = true;
      props.onCompositionStart?.(event);
    },
    onCompositionEnd(event: React.CompositionEvent<T>) {
      composing.current = false;
      applyEdit(event.currentTarget, normalize, true);
      props.onCompositionEnd?.(event);
    },
  };
};

export { useNormalizedProps };

export type { NormalizationProps };
