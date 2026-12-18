---
title: "Image"
story: Image
---

Set `variant="image"` on `AttachmentMedia` and render an `<img>` inside it. Leave out `AttachmentContent` and the attachment becomes a tile: the image fills a square as tall as a card, and a `tooltip` names it on hover.

Image attachments open in a [Lightbox](/docs/blocks/lightbox). Wrap the media in `LightboxTrigger`, render it as an `AttachmentTrigger`, and attach the trigger's `imageRef` to the thumbnail. The trigger takes the media's place, so the open transition grows the thumbnail into the slide and reuses its pixels until the full image loads, while the whole card stays clickable. Give each trigger the same `itemId` as its `LightboxItem`.

```tsx
<Lightbox>
  <AttachmentGroup>
    {images.map((image) => (
      <Attachment key={image.name} tooltip={image.name}>
        <LightboxTrigger
          aria-label={`Open ${image.name}`}
          itemId={image.id}
          render={<AttachmentTrigger />}
        >
          {({ imageRef }) => (
            <AttachmentMedia variant="image">
              <img ref={imageRef} src={image.thumbnail} alt={image.alt} />
            </AttachmentMedia>
          )}
        </LightboxTrigger>
        <AttachmentRemove aria-label={`Remove ${image.name}`} />
      </Attachment>
    ))}
  </AttachmentGroup>
  <LightboxContent aria-label="Attached images">
    {/* one LightboxItem per image */}
  </LightboxContent>
</Lightbox>
```
