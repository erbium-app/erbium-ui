import {
  QRCode as QRCodePrimitive,
  useQRCode,
} from "@erbium-ui/react-native/qr-code";
import type {
  QRCodeImageProps as QRCodeImagePrimitiveProps,
  QRCodeLogoProps,
  QRCodeRootProps,
} from "@erbium-ui/react-native/qr-code";
import * as React from "react";
import { StyleSheet, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import { withUniwind } from "uniwind";

import { scoped } from "#components/text-scope";
import { splitChildren } from "#lib/children";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Text } from "./text";
import type { TextProps } from "./text";

/*
 * A QR code in the colour of text, without a surface of its own, so it sits on whatever holds it.
 */

/** Takes `currentColor` from the text classes. */
const Ink = withUniwind(Svg, {
  color: { fromClassName: "className", styleProperty: "color" },
});

type QRCodeTone = "accent" | "default";

const ToneContext = React.createContext<QRCodeTone>("default");

const imageClassNames = { default: "w-40", lg: "w-56", sm: "w-28" } as const;

interface QRCodeImageProps extends Styled<QRCodeImagePrimitiveProps> {
  size?: keyof typeof imageClassNames | undefined;
}

/** The drawn code. Say what scanning does in `aria-label`. A `QRCodeLogo` goes inside. */
const QRCodeImage = ({
  children,
  className,
  size = "default",
  ...props
}: QRCodeImageProps) => {
  const drawing = useQRCode();
  const isAccent = React.useContext(ToneContext) === "accent";
  const viewBox = `0 0 ${String(drawing.size)} ${String(drawing.size)}`;

  return (
    <QRCodePrimitive.Image
      {...props}
      className={cn("max-w-full", imageClassNames[size], className)}
    >
      <Ink
        className="text-foreground"
        style={StyleSheet.absoluteFill}
        viewBox={viewBox}
      >
        <Path d={drawing.modules} fill="currentColor" />
      </Ink>
      <Ink
        className={isAccent ? "text-link" : "text-foreground"}
        style={StyleSheet.absoluteFill}
        viewBox={viewBox}
      >
        <Path d={drawing.eyeFrames} fill="currentColor" fillRule="evenodd" />
        <Path d={drawing.eyeCenters} fill="currentColor" />
      </Ink>
      {children}
    </QRCodePrimitive.Image>
  );
};

/** An icon or picture in the middle. Set `logoSize` on `QRCode` to keep its space clear. */
const QRCodeLogo = ({
  children,
  className,
  ...props
}: Styled<QRCodeLogoProps>) => (
  <QRCodePrimitive.Logo
    {...props}
    {...scoped(cn("text-foreground", className), children, "size-full")}
  />
);

interface QRCodeProps extends Styled<QRCodeRootProps> {
  /** `accent` draws the eyes in the colour of links. @default "default" */
  tone?: QRCodeTone | undefined;
}

/**
 * A code a camera can read. Without children it draws a `QRCodeImage`; compose one to label it,
 * size it or add a logo.
 */
const QRCode = ({
  children,
  className,
  tone = "default",
  ...props
}: QRCodeProps) => (
  <ToneContext.Provider value={tone}>
    <QRCodePrimitive.Root
      {...props}
      {...scoped(
        cn("max-w-full items-center gap-related self-center", className),
        children ?? <QRCodeImage />
      )}
    />
  </ToneContext.Provider>
);

/** Lies over the code while it should not be scanned. Say why, and give the way back. */
const QRCodeOverlay = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "absolute inset-0 items-center justify-center gap-related p-panel-sm text-center text-control",
      className
    )}
  />
);

/** Holds a `QRCodeImage` and a `QRCodeOverlay`. The code fades under the overlay. */
const QRCodeFrame = ({ children, ...props }: BoxProps) => {
  const { parts, rest } = splitChildren(children, QRCodeOverlay);
  const isCovered = parts.length > 0;

  return (
    <Box {...props}>
      <View
        aria-hidden={isCovered}
        className={isCovered ? "opacity-15" : undefined}
        importantForAccessibility={isCovered ? "no-hide-descendants" : "auto"}
      >
        {rest}
      </View>
      {parts}
    </Box>
  );
};

/** A line under the code: what it opens, or how long it lasts. */
const QRCodeCaption = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn(
      "max-w-56 text-center text-caption text-muted-foreground",
      className
    )}
  />
);

export {
  QRCode,
  QRCodeCaption,
  QRCodeFrame,
  QRCodeImage,
  QRCodeLogo,
  QRCodeOverlay,
};

export type { QRCodeImageProps, QRCodeProps, QRCodeTone };
