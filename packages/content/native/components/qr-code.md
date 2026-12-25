---
title: "QR Code"
description: "A code that opens a link or holds text."
---

`QRCode` draws its `value` in the colour of text, with no surface of its own. Compose a `QRCodeImage` to size it, and say in its `aria-label` what scanning does.

For a logo, set `logoSize` to a part of the width, up to `0.3`, and put a `QRCodeLogo` in the image. Its space is kept clear, and error correction recovers what it covers. Put a `QRCodeOverlay` beside the image in a `QRCodeFrame` when the code has expired.

In dark mode the code is light on dark, which most cameras read. For the ones that do not, put it on a light surface.
