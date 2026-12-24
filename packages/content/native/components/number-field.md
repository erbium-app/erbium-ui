---
title: "Number Field"
description: "A numeric input with step controls."
---

The number shows formatted, and as plain digits while it is being edited. Holding a button keeps stepping. Typed numbers are kept between `min` and `max`; pass `allowOutOfRange` to show an error instead.

Set `min` to 0 or more for a number pad. The number pads of iOS have no minus, so a field that takes negative numbers gets a fuller keyboard.

It has no label to scrub and no animated digits, and it groups digits when the field loses focus rather than while typing.
