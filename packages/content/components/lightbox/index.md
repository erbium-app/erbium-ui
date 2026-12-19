---
title: "Lightbox"
description: "A fullscreen image viewer with thumbnail transitions, zoom, and swipe navigation."
---

## Composition

For a known list of images, put `<LightboxGallery label="Attachments" items={images} />` inside `Lightbox` alongside the triggers. Each item needs a unique string `id`, a caption in `label`, a full-size `src`, and its pixel `width` and `height`. Ramka uses those dimensions to fit the image between the controls before it loads. Match each trigger’s `itemId` to the corresponding `id`. Supply `alt` for a separate image description. The gallery uses the label as the default alt text and hides navigation for a single image. The active label shows at the start of the header, beside the slide dots and opposite Close, so the footer under the image holds only what you put there, such as actions or a composer. In your own layout, put `LightboxCaption` in the header's first column. See [message attachments](/docs/components/message).

For custom controls, wrap a gallery in `Lightbox`. Give each `LightboxItem` its position as `index`, starting at zero, and a unique string as `itemId`, such as the photo's id or URL. A `LightboxTrigger` opens the item with the same `itemId`. The root's `value` is the active `itemId`, and `onValueChange` also reports its `index`. Attach the trigger's `imageRef` to the thumbnail image for the open and close transitions. Give `LightboxMedia` the full image's dimensions so it can fit the image to the viewport before it loads.

The gallery example shows one `LightboxThumbnail` per slide in the footer. Nest the thumbnails inside `LightboxThumbnailStripTrack` and `LightboxThumbnailStrip`, and give each an accessible label and the index of its slide. For a single image, use one trigger and slide and omit the navigation controls and thumbnail strip. Use `createLightboxHandle` with the root's `handle` prop to open a slide from code. When one lightbox serves many galleries, give each trigger a `payload` and read it inside with `useLightboxPayload`, as [Reference Preview](/docs/editor/reference-preview) does. To open from another control, render the trigger as that control with `render`; it keeps the control's styles and `data-slot`. [Attachment](/docs/components/attachment#viewing-in-a-lightbox) uses this for image attachments.

## Closing onto the item in view

Paging through the lightbox scrolls each item's trigger into view behind it, in every scroll area around the trigger, such as an attachment row or a chat transcript. Closing then shrinks the image back into a trigger on screen, even one that was scrolled out of view when the lightbox opened. A horizontal strip centres the trigger, so scroll snapping keeps it in place. The lightbox covers the page while this happens, so nothing jumps. Pass `scrollTriggerIntoView={null}` to the root to turn it off, or your own options to change where the trigger lands.

## Keeping a composer under the image

An agent's chat can show generated images and let the user keep prompting while one is open. Wrap the box in `LightboxCompanion` where it sits on the page, and put a `LightboxCompanionSlot` in a `LightboxGallery`'s children or a `LightboxFooter`. While the lightbox is open, the companion renders the box in the slot, and the box morphs between the two places on the lightbox's own duration and easing.

The companion measures the box while it's on the page and keeps that height while the box is away, so nothing behind the lightbox moves. The slot takes the box's size as soon as the lightbox mounts, before the image is fitted above it, so the image doesn't move when the box arrives. The box keeps its React context but mounts again in each place, so keep its state above it: put `Composer.Root` around the chat and the lightbox, and the draft, its attachments, its history and its first beam belong to the root. Escape in the box closes the lightbox, after any open suggestions.

To attach the open image to the draft, give `Lightbox` a handle from `createLightboxHandle` and read it with `useActiveLightbox(handle)`: the image at its `index` goes in the root's `attached` until it returns `null`. Its chip leads the draft from the moment the lightbox mounts, and paging swaps it in place. When the lightbox closes, the reference goes: it mirrors what the reader is looking at, and one kept after closing would be sent unseen. Offer a way to attach an image for good, such as a context menu, with `useComposerAttachments().attach`.

## Provider

Mount one `LightboxProvider` at the app root, beside `TooltipProvider`. The lightboxes inside show one at a time: while one is in view, the triggers of every other lightbox are disabled. A composer moved under the open image therefore keeps its tiles and mentions, but they open nothing over it. `useActiveLightbox()` reads the lightbox in view from anywhere inside, as its `handle` and the `index` of its item, from the moment it mounts until it has closed; pass a handle to read only that lightbox. Outside a provider it returns `null`, and lightboxes open independently.

## Slide indicator

Use `LightboxStepIndicator` inside `LightboxHeader` or `LightboxFooter` for clickable slide dots. It reads the slide count and active index from `Lightbox`, and stays synchronized with swipes, arrow buttons, and keyboard navigation. Every dot can select its slide directly, including jumping from first to last. Long galleries show seven dots at a time, following the current slide; change it with `maxVisible`.

```tsx
<LightboxHeader className="justify-center">
  <LightboxStepIndicator labels={["Front view", "Side view", "Detail"]} />
</LightboxHeader>
```

`labels` supplies accessible names and hover/focus tooltips in slide order; otherwise the buttons are named “Slide 1”, “Slide 2”, and so on. The current slide is marked with `aria-current`, and slide changes are announced to screen readers. The indicator uses the design system's `StepIndicator` dots variant and replaces the numeric `LightboxCounter`.

## Accessibility

Give `LightboxContent` an accessible name and supply alt text for each image. The gallery supports keyboard navigation and returns focus to the trigger after closing. Click the background or press Escape to close it. Set the root's `dir` to `rtl` for a right-to-left gallery when direction is scoped below the document.

## Portal container

`LightboxContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the lightbox visible. The step indicator's tooltips follow it.
