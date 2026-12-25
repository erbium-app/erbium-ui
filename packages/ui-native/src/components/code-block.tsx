import * as React from "react";
import { ScrollView } from "react-native";

import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import { Icon } from "./icon";
import { Text } from "./text";

interface CodeBlockProps extends Omit<BoxProps, "children"> {
  code: string;
  /** @default "Copy code" */
  copyLabel?: string | undefined;
  /**
   * Copies the code, for example with `expo-clipboard`. With it the block has a copy button, which
   * shows how a promise it returns ends.
   */
  onCopy?: ((code: string) => Promise<void> | undefined) | undefined;
  /** A file name or a language, above the code. */
  title?: string | undefined;
}

/** Code as it was written. Lines do not wrap; they scroll sideways. */
const CodeBlock = ({
  className,
  code,
  copyLabel = "Copy code",
  onCopy,
  title,
  ...props
}: CodeBlockProps) => {
  const copy =
    onCopy === undefined ? null : (
      <Button
        aria-label={copyLabel}
        onPress={async () => {
          await onCopy(code);
        }}
        size="icon-sm"
        variant="ghost"
      >
        {/* oxlint-disable-next-line erbium-controls/use-copy-button -- `CopyButton` is on the web only: the app copies. */}
        <Icon name="copy" />
      </Button>
    );

  return (
    <Box
      {...props}
      className={cn("w-full overflow-hidden rounded-lg bg-muted", className)}
    >
      {title === undefined ? null : (
        <Box className="min-h-control flex-row items-center justify-between ps-3 pe-0.5">
          <Text
            className="shrink text-control-sm text-muted-foreground"
            numberOfLines={1}
          >
            {title}
          </Text>
          {copy}
        </Box>
      )}
      <ScrollView
        contentContainerClassName={cn("p-3", title !== undefined && "pt-0")}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <Text
          className="font-mono text-caption text-foreground"
          selectable
          style={{ writingDirection: "ltr" }}
        >
          {code}
        </Text>
      </ScrollView>
      {title === undefined && copy !== null ? (
        <Box className="absolute inset-e-0.5 top-0.5">{copy}</Box>
      ) : null}
    </Box>
  );
};

export { CodeBlock };

export type { CodeBlockProps };
