import * as React from "react";
import { Text as NativeText } from "react-native";
import type { TextProps as NativeTextProps } from "react-native";

import { TextClassContext } from "#components/text-scope";
import { cn } from "#lib/utils";

interface TextProps extends Omit<NativeTextProps, "className"> {
  className?: string | undefined;
  ref?: React.Ref<React.ComponentRef<typeof NativeText>> | undefined;
}

/** Text in the style of the component around it. Its own classes win. */
const Text = ({ className, ...props }: TextProps) => (
  <NativeText
    {...props}
    className={cn(React.useContext(TextClassContext), className)}
  />
);

export { Text };

export type { TextProps };
