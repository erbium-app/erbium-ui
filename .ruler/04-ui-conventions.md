# UI conventions

- **Icons**. Draw every icon with `Icon`; other icon libraries are lint errors. Add a missing one as an SVG in `packages/icons/svg/ui` (follows the text color) or `svg/files` (stays as drawn), then run `vp run icons:generate`. Each mark has one name, so a downstream replacement reaches every component. Only `lib/file-tree-icons` and `IconSprite` may import `@erbium-ui/icons/symbols`, the whole set as text. Compose icons as children or named parts, never `icon` props; item data may carry one. Truncating titles take a string, with the icon beside it.
- **Styles**. Inherit font smoothing from `html`. Use `subpixel-antialiased` for light surfaces in dark shells and body text above weight 300 on dark surfaces. Fade to transparent with `gradient-ease-in-out` for backgrounds, or manual stops for masks and custom gradients.
- **Chat**. Scroll transcripts with `MessageScrollerViewport`, rows with `Message` and `MessageContent`, bubbles with `Bubble`, and streaming replies with `StreamingResponse`. For a table of contents, pass the viewport as `scrollRoot` and scope headings to the reply.
- **Forms**. Wrap unbound controls in `field.Field` with `field.FieldError`, keeping controls as direct children so rejected submits shake. Use `shakeOn` for layout exceptions. For questionnaires, declare `required` in `items`, let `QuestionnaireForm` validate and shake, and render one `QuestionnaireStepIndicator` outside the items.
- **Choices**. Mark controls with `data-choice` and use horizontal `Field` or `FieldItem`; `choice-row` aligns labels. Controls taller or shorter than `--choice-size` set and use `--choice-height`.
- **Loading**. Render known content at its final size and enhance it in place. For unknown content, use `Skeleton` with sample data, or `SkeletonSuspense`. Size fetched-table columns and supply a full sample page. Use Skeleton's empty and error states and `lib/skeleton-hints.ts` for primitive hints. Keep Skullet imports and attributes inside `skeleton.tsx`. Showcase examples use `useSimulatedFetch` without reload buttons.

## Hooks and interactions

- Use `Toggle` for pressed controls, `useToggle` for independent boolean flips and `useState` when a callback supplies the next value.
- In UI wrappers, use `#lib/use-controllable-state` when every change is reported and only uncontrolled changes update local state. Headless `#internal/use-controlled-state` remembers requested changes even while controlled. Preserve cancellation, change reasons and the meaning of an explicit `undefined`.
- Use Base UI’s `useTimeout` for a replaceable component timer and TanStack Pacer for debouncing. Use `useEventListener` for one mounted target, or share an abort signal among listeners that start and stop together.
- Prefer CSS for motion styles. Use `useReducedMotion` for live React updates and `prefersReducedMotion` at the start of an imperative action.
- Extract shared behavior when callers have the same lifecycle and the result simplifies them. Keep persistence opt-in and keep browser storage reads out of server rendering.
