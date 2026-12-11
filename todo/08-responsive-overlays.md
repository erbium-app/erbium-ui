# 08 — Responsive overlays

- [ ] Record actual failures at phone and tablet sizes: clipping, scroll lock, keyboard overlap, safe areas, focus and RTL.
- [ ] Specify the viewport/pointer policy, SSR default and explicit presentation overrides before adding responsive behavior.
- [ ] Prototype breakpoint changes without losing open state, form values or focus. Decide whether root swapping is acceptable.
- [ ] Verify which modal drawers should indent the page, including nested drawers and desktop use.
- [ ] Review handle, dismissal, title, coarse-pointer autofocus, landscape safe areas, width caps and toast layering against current Drawer behavior.
- [ ] Adopt responsive presentation per overlay only after its interaction semantics are proven.

## Candidate presentation

- Dialog and Command: bottom drawer on phones.
- Alert Dialog: preserve deliberate confirmation; prohibit accidental gesture dismissal.
- Sheet: decide its relationship to Drawer before merging APIs (see [18](./18-closed-apis.md)).
- Popover and value pickers: consider drawer presentations with keyboard-safe search.
- Menus: preserve action/checkbox/radio semantics and the `searchable` filter header in drawer presentations.
- Hover Card: define a touch alternative.
- Tooltip, Toast and Navigation Menu keep their semantics rather than becoming drawers.

These are design candidates. Verify long content, nesting, RTL, reduced motion, focus restoration and SSR.
