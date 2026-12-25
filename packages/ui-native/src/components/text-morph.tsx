import * as React from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
} from "react-native-reanimated";

import { TextClassContext } from "#components/text-scope";
import { cn } from "#lib/utils";

const entering = FadeInDown.duration(200);
const exiting = FadeOutUp.duration(150);
const moving = LinearTransition.duration(200);

/** A letter outside the Latin alphabet, which may join with the next one. */
const joiningLetter = /(?![a-z\u00C0-\u024F])\p{L}/iu;

interface Glyph {
  id: string;
  text: string;
}

/**
 * Names each character by itself and how often it appeared, so one that stays keeps its element and
 * moves. A number is counted from its end, so its digits keep their places.
 */
const glyphsOf = (text: string, fromEnd: boolean): Glyph[] => {
  // oxlint-disable-next-line typescript/no-misused-spread -- Hermes has no `Intl.Segmenter`, and this draws numbers and Latin labels.
  const characters = [...text];
  const seen = new Map<string, number>();

  const name = (character: string) => {
    const count = seen.get(character) ?? 0;
    seen.set(character, count + 1);

    return { id: `${character}${String(count)}`, text: character };
  };

  return fromEnd
    ? characters.map((character, index) => ({
        id: `${String(characters.length - index)}${character}`,
        text: character,
      }))
    : characters.map(name);
};

interface TextMorphProps extends Omit<ViewProps, "children" | "className"> {
  /** A number, or a short text. A number is written for `locale`. */
  children: number | string;
  /** Styles the text. */
  className?: string | undefined;
  locale?: string | undefined;
}

/**
 * Text whose characters move to their new places when it changes. For numbers and short labels:
 * letters that join, as in Arabic, come apart, so the text then changes without moving.
 */
const TextMorph = ({
  children,
  className,
  locale,
  ...props
}: TextMorphProps) => {
  const inherited = React.useContext(TextClassContext);
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- `children` is this component's own `string | number` contract.
  const isNumber = typeof children === "number";
  const text = isNumber ? children.toLocaleString(locale) : children;
  const joins = joiningLetter.test(text);
  const glyphs = joins ? [{ id: text, text }] : glyphsOf(text, isNumber);

  return (
    <View
      accessible
      aria-label={text}
      accessibilityRole="text"
      {...props}
      // Digits read left to right in every language.
      className="flex-row"
      style={[{ direction: joins ? "inherit" : "ltr" }, props.style]}
    >
      {glyphs.map((glyph) => (
        <Animated.Text
          className={cn(
            "text-control text-foreground tabular-nums",
            inherited,
            className
          )}
          entering={joins ? undefined : entering}
          exiting={joins ? undefined : exiting}
          key={glyph.id}
          layout={moving}
        >
          {glyph.text}
        </Animated.Text>
      ))}
    </View>
  );
};

export { TextMorph };

export type { TextMorphProps };
