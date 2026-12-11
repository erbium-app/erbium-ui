# 02 — Base UI APIs

Audit of how the wrappers pass Base UI behavior through. Preserve Base UI state attributes, logical CSS, refs and `render` composition; do not treat source presence as proof that interaction and SSR checks pass.

- [ ] Review provider composition examples for direction, CSP nonces, tooltips, toasts and overlays in a real app setup.
- [ ] Verify nonce behavior, portal placement and hydration in representative SSR integrations.
- [ ] Audit missing portal, positioner, backdrop, arrow and viewport props in overlay wrappers; document intentional restrictions on each component page (this is also the documentation step of [18](./18-closed-apis.md)).
- [ ] Review toast managers across multiple roots: dismissal, keyboard access, RTL placement and cleanup.
