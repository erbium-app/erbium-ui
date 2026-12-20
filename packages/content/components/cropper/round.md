---
title: "Round crop"
story: Round
---

Add `rounded-full` to `CropperFrame` for a round guide. The saved image stays square, so any avatar radius works with it. Pass `round: true` to `getBlob` to make the corners transparent instead.

`CropperControls` renders every control. Give it children to keep only some, such as `CropperZoom` alone.
