import * as React from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type {
  PressableProps,
  TextInputProps,
  TextProps,
  ViewProps,
} from "react-native";

import type { TextElement, TextInputElement, ViewElement } from "./elements";

/** What a part knows about itself. Each entry is also a `data-*` attribute for style variants. */
/** What a state value may be, so every one can become a `data-*` attribute. */
type StateValue = boolean | number | string | null;

/** The state of a part, for its attributes and its `className` and `render` functions. */
interface StateValues {
  [name: string]: StateValue;
}

type PartState = StateValues;

/** The element a part renders, or a function that builds it from the part's props and state. */
type RenderProp<TState> =
  | React.ReactElement
  | ((props: PartElementProps, state: TState) => React.ReactElement);

/** The props a part hands to its element. Spread all of them, the ref included. */
// oxlint-disable-next-line typescript/no-explicit-any -- the element is the consumer's, so its props are open here and checked where the part is declared.
type PartElementProps = Record<string, any>;

type PartProps<TProps, TElement, TState> = Omit<
  TProps,
  "className" | "ref" | "role"
> & {
  /** Classes for the element, or a function that picks them from the part's state. */
  className?: string | ((state: TState) => string | undefined) | undefined;
  ref?: React.Ref<TElement> | undefined;
  /** Replaces the element. It keeps the part's behaviour, state and accessibility. */
  render?: RenderProp<TState> | undefined;
  role?: ViewProps["role"];
};

type ViewPartProps<TState = PartState> = PartProps<
  ViewProps,
  ViewElement,
  TState
>;

type TextPartProps<TState = PartState> = PartProps<
  TextProps,
  TextElement,
  TState
>;

type TextInputPartProps<TState = PartState> = PartProps<
  TextInputProps,
  TextInputElement,
  TState
>;

type PressablePartProps<TState = PartState> = PartProps<
  PressableProps,
  ViewElement,
  TState
>;

const isFunction = (value: unknown): value is (...args: unknown[]) => unknown =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- props that take "a value or a function" are React Native's and this package's own contract; this reads that contract.
  typeof value === "function";

const handlerName = /^on[A-Z]/u;

/** Sets a ref of either kind and returns its cleanup. */
const attachRef = <T,>(ref: React.Ref<T> | undefined, node: T | null) => {
  // Narrowed here rather than by `isFunction`, whose type would widen what the ref takes.
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a ref is a function or an object by React's contract.
  if (typeof ref === "function") {
    const cleanup = ref(node);

    return isFunction(cleanup)
      ? cleanup
      : () => {
          ref(null);
        };
  }

  if (ref === null || ref === undefined) {
    return;
  }

  ref.current = node;

  return () => {
    ref.current = null;
  };
};

/** One callback ref for several. It changes only when one of them does. */
const useComposedRefs = <T,>(
  first: React.Ref<T> | undefined,
  second: React.Ref<T> | undefined,
  third?: React.Ref<T>
): React.RefCallback<T> =>
  React.useCallback(
    (node: T | null) => {
      const cleanups = [first, second, third].map((ref) =>
        attachRef(ref, node)
      );

      return () => {
        for (const cleanup of cleanups) {
          cleanup?.();
        }
      };
    },
    [first, second, third]
  );

const mergeStyles = (own: unknown, theirs: unknown): unknown => {
  if (own === undefined || theirs === undefined) {
    return theirs ?? own;
  }

  if (isFunction(own) || isFunction(theirs)) {
    return (state: unknown) => [
      isFunction(own) ? own(state) : own,
      isFunction(theirs) ? theirs(state) : theirs,
    ];
  }

  return [own, theirs];
};

/**
 * Lays the consumer's props over the part's own. Handlers run in turn, the consumer's first;
 * styles and classes add up; accessibility state and value merge by field.
 */
const mergeProps = (
  own: PartElementProps,
  theirs: PartElementProps
): PartElementProps => {
  const merged: PartElementProps = { ...own };

  for (const [name, value] of Object.entries(theirs)) {
    const current: unknown = own[name];

    // A render element with a default disabled={false} must respect its parent control.
    if (value === undefined || (name === "disabled" && current === true)) {
      continue;
    }

    if (handlerName.test(name) && isFunction(current) && isFunction(value)) {
      merged[name] = (...args: unknown[]) => {
        const result = value(...args);
        const ownResult = current(...args);

        return ownResult ?? result;
      };
    } else if (name === "style") {
      merged[name] = mergeStyles(current, value);
    } else if (name === "className") {
      merged[name] = [current, value].filter(Boolean).join(" ") || undefined;
    } else if (name === "accessibilityState" || name === "accessibilityValue") {
      merged[name] = {
        // oxlint-disable-next-line typescript/no-misused-spread -- both props are plain objects.
        ...(current instanceof Object ? current : null),
        ...value,
      };
    } else if (name === "accessibilityActions" && Array.isArray(current)) {
      merged[name] = [...current, ...value];
    } else {
      merged[name] = value;
    }
  }

  return merged;
};

const capital = /[A-Z]/gu;

/** `{ open: true }` becomes `data-open={true}`, which `data-open:` style variants match. */
const dataAttributes = (state: PartState): PartElementProps =>
  Object.fromEntries(
    Object.entries(state).map(([name, value]) => [
      // oxlint-disable-next-line sonarjs/no-nested-template-literals -- a hyphen and one letter.
      `data-${name.replaceAll(capital, (letter) => `-${letter.toLowerCase()}`)}`,
      value ?? undefined,
    ])
  );

const defaults = {
  input: TextInput,
  pressable: Pressable,
  text: Text,
  view: View,
};

interface PartOptions<TElement, TState extends PartState> {
  /** The element to render without a `render` prop. */
  as: keyof typeof defaults;
  /** The part's own props, under the consumer's. */
  own?: PartElementProps;
  ownRef?: React.Ref<TElement>;
  /** The consumer's props. */
  props: PartElementProps;
  state: TState;
}

/** Renders one part: merges its props with the consumer's and applies `render`. */
const Part = <TElement, TState extends PartState>({
  as,
  own = {},
  ownRef,
  props,
  state,
}: PartOptions<TElement, TState>) => {
  const { className, ref, render, ...rest } = props;

  const element: React.ReactElement<PartElementProps> | undefined =
    React.isValidElement<PartElementProps>(render) ? render : undefined;

  const composedRef = useComposedRefs<TElement>(
    ref,
    ownRef,
    element?.props.ref
  );

  const merged = mergeProps(
    { ...dataAttributes(state), ...own },
    { ...rest, className: isFunction(className) ? className(state) : className }
  );

  if (isFunction(render)) {
    const renderPart =
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `render` is typed where each part declares its props.
      render as (props: PartElementProps, state: TState) => React.ReactElement;

    // oxlint-disable-next-line react/refs -- the ref is handed on, not read.
    return renderPart({ ...merged, ref: composedRef }, state);
  }

  if (element !== undefined) {
    const { children, ...elementProps } = element.props;

    // oxlint-disable-next-line react/no-clone-element -- `render={<Button />}` is the contract, as in Base UI.
    return React.cloneElement(element, {
      ...mergeProps(merged, elementProps),
      ref: composedRef,
      ...(children === undefined ? null : { children }),
    });
  }

  const Element = defaults[as] as React.ComponentType<PartElementProps>;

  return <Element {...merged} ref={composedRef} />;
};

export { isFunction, mergeProps, Part, useComposedRefs };

export type {
  PartElementProps,
  StateValues,
  PressablePartProps,
  TextInputPartProps,
  TextPartProps,
  ViewPartProps,
};
