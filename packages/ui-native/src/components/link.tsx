import * as React from "react";
import { Linking } from "react-native";
import type {
  GestureResponderEvent,
  TextProps as NativeTextProps,
} from "react-native";

import { cn } from "#lib/utils";

import { Text } from "./text";
import type { TextProps } from "./text";

interface LinkTarget {
  /** A URL to open outside the app, such as `https:` or `mailto:`. */
  href?: string | undefined;
  /** Navigates inside the app. With it, `href` is not opened. */
  onPress?: NativeTextProps["onPress"] | undefined;
}

/** What a press on a link does. */
const useOpenLink = ({ href, onPress }: LinkTarget) =>
  React.useCallback(
    (event: GestureResponderEvent) => {
      if (onPress !== undefined && onPress !== null) {
        onPress(event);
      } else if (href !== undefined) {
        void Linking.openURL(href);
      }
    },
    [href, onPress]
  );

interface LinkProps extends Omit<TextProps, "onPress">, LinkTarget {}

/**
 * Text that leads somewhere. It opens `href` by itself. For a screen of the app pass `onPress`, or
 * wrap it in the router's own link: `<RouterLink asChild href="/settings"><Link>…</Link></RouterLink>`.
 */
const Link = ({ className, href, onPress, ...props }: LinkProps) => {
  const open = useOpenLink({ href, onPress });

  return (
    <Text
      accessible
      role="link"
      suppressHighlighting
      {...props}
      className={cn("text-link underline active:opacity-60", className)}
      onPress={open}
    />
  );
};

export { Link, useOpenLink };

export type { LinkProps, LinkTarget };
