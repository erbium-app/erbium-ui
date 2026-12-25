---
title: "QR Code"
description: "A QR code as paths to draw."
---

The primitive encodes the value and returns SVG paths. It draws nothing itself, so use `react-native-svg` or Skia.

Use the styled [QR Code](/docs/native/components/qr-code) for Erbium’s design.

## Anatomy

```tsx
import { QRCode, useQRCode } from "@erbium-ui/react-native/qr-code";
import { Path, Svg } from "react-native-svg";

const Drawing = () => {
  const { eyeCenters, eyeFrames, modules, size } = useQRCode();

  return (
    <Svg viewBox={`0 0 ${size} ${size}`}>
      <Path d={modules} />
      <Path d={eyeFrames} fillRule="evenodd" />
      <Path d={eyeCenters} />
    </Svg>
  );
};

<QRCode.Root value="https://erbium.app">
  <QRCode.Image aria-label="Scan to open erbium.app">
    <Drawing />
    <QRCode.Logo />
  </QRCode.Image>
</QRCode.Root>;
```
