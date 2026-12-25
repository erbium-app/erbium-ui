import {
  encodeQRCode,
  getQRCodeEyeCentersPath,
  getQRCodeEyeFramesPath,
  getQRCodeModulesPath,
  QR_CODE_MARGIN,
} from "@erbium/core/qr-code";
import type { QRCodeData, QRCodeOptions } from "@erbium/core/qr-code";
import * as React from "react";
import type { DimensionValue } from "react-native";

import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type { ViewPartProps } from "#internal/part";

interface QRCodeDrawing {
  data: QRCodeData;
  /** The path of the eyes' centres. */
  eyeCenters: string;
  /** The path of the eyes' rings. Fill it with `fillRule="evenodd"`. */
  eyeFrames: string;
  /** The empty modules around the code. */
  margin: number;
  /** The path of the data modules. */
  modules: string;
  /** The width and height of the drawing in modules, with its margin. */
  size: number;
}

const [Context, useDrawing] = createPartContext<QRCodeDrawing>("QRCode.Root");

/** The surrounding code as SVG paths, to draw with `react-native-svg` or Skia. */
const useQRCode = () => useDrawing("useQRCode");

interface QRCodeRootProps extends ViewPartProps, QRCodeOptions {
  /** Empty modules around the code. Scanners expect 4. @default 4 */
  margin?: number | undefined;
}

/** Encodes the value. Throws when it is longer than a QR code holds, which is 2,953 bytes. */
const Root = ({
  level,
  logoSize,
  margin = QR_CODE_MARGIN,
  minVersion,
  value,
  ...props
}: QRCodeRootProps) => {
  const drawing = React.useMemo(() => {
    const data = encodeQRCode({ level, logoSize, minVersion, value });

    return {
      data,
      eyeCenters: getQRCodeEyeCentersPath(data.size, { margin }),
      eyeFrames: getQRCodeEyeFramesPath(data.size, { margin }),
      margin,
      modules: getQRCodeModulesPath(data, { margin }),
      size: data.size + margin * 2,
    };
  }, [level, logoSize, margin, minVersion, value]);

  return (
    <Context.Provider value={drawing}>
      <Part as="view" props={props} state={{}} />
    </Context.Provider>
  );
};

type QRCodeImageProps = ViewPartProps;

/** The square to draw in. Say in `aria-label` what scanning it does. */
const Image = (props: QRCodeImageProps) => (
  <Part
    as="view"
    own={{
      "aria-label": "QR code",
      accessible: true,
      role: "img",
      style: { aspectRatio: 1 },
    }}
    props={props}
    state={{}}
  />
);

const percent = (part: number, whole: number): DimensionValue =>
  `${(part / whole) * 100}%`;

type QRCodeLogoProps = ViewPartProps;

/** Lies over the space `logoSize` keeps clear. Renders nothing without one. */
const Logo = (props: QRCodeLogoProps) => {
  const { data, margin, size } = useDrawing("QRCode.Logo");

  if (data.cutout === null) {
    return null;
  }

  return (
    <Part
      as="view"
      own={{
        "aria-hidden": true,
        importantForAccessibility: "no-hide-descendants",
        style: {
          alignItems: "center",
          height: percent(data.cutout.size, size),
          justifyContent: "center",
          left: percent(data.cutout.x + margin, size),
          position: "absolute",
          top: percent(data.cutout.y + margin, size),
          width: percent(data.cutout.size, size),
        },
      }}
      props={props}
      state={{}}
    />
  );
};

/** A code a camera can read. */
const QRCode = { Image, Logo, Root };

export { QRCode, useQRCode };

export type {
  QRCodeDrawing,
  QRCodeImageProps,
  QRCodeLogoProps,
  QRCodeRootProps,
};

export * from "@erbium/core/qr-code";
