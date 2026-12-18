---
title: "Attachment"
story: Attachment
---

Display an attachment within a message.

Wrap each message’s attachment group in one `Lightbox`. Give each image a `LightboxTrigger` rendered as an `AttachmentTrigger`. Match its `itemId` to the image’s `id` in `LightboxGallery`. Only images belong in the gallery, so file actions stay independent.

When thumbnails and inline mentions should share a gallery, use [Reference Preview](/docs/editor/reference-preview) around both instead.
