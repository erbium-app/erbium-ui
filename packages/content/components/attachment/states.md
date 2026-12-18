---
title: "States"
story: States
---

Set `state` to reflect the upload lifecycle. Each state is shown as a card and as an image tile. `uploading` and `processing` run a beam around the rim, shimmer a card's title and dim an image. `error` turns the rim to the error color and shows Retry: beside a card's name, or over a tile's image. A tile's tooltip names it and gives its status until it is done; once it fails, Retry's tooltip takes over. [UploadAttachment](/docs/blocks/dropzone) sets all of this from an upload.
