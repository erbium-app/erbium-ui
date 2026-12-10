---
title: "Steps"
description: "A numbered sequence to follow, or a process and how far along it is."
---

## Usage

Import from `@erbium/ui/components/steps`. Steps number themselves and take any content, so they suit instructions as they are.

```tsx
<Steps>
  <StepsItem>
    <StepsMarker />
    <StepsContent>
      <StepsTitle>Install the package</StepsTitle>…
    </StepsContent>
  </StepsItem>
  <StepsItem>
    <StepsMarker />
    <StepsContent>
      <StepsTitle>Import the parts</StepsTitle>
    </StepsContent>
  </StepsItem>
</Steps>
```

Steps only display. They hold no state and move nowhere.

## Which component to use

| Component | Use it when |
| --- | --- |
| Steps | The reader follows a known sequence, or sees how far along it is. |
| [Stepper](/docs/components/stepper) | The user moves through the steps, and each one is checked before the next. |
| [Step Indicator](/docs/blocks/step-indicator) | Only the position matters, as dots. |
| [Trace](/docs/blocks/trace) | An agent reports work as it happens, so the steps are not known up front. |

Stepper draws its steps with the same markers and lines.

## Composition

```text
Steps
└── StepsItem
    ├── StepsMarker
    └── StepsContent
        ├── StepsTitle
        └── StepsDescription
```

| Part | Renders |
| --- | --- |
| `Steps` | An `ol`. `orientation` is `vertical` (default) or `horizontal`. |
| `StepsItem` | An `li`, with the line to the next step. `status` is `complete`, `current` or `upcoming`. |
| `StepsMarker` | The step's number, or a check once it is complete. Children replace both. |
| `StepsContent` | Everything beside the marker. |
| `StepsTitle` | The step's name. Its first line is level with the marker at any text size. |
| `StepsDescription` | Secondary text under the title. |

`--steps-marker` on `Steps` sets the size of its markers.

## Status

Leave `status` out for instructions. For a process under way, such as an order or a deploy, give every item one. The fill marks the current step, and the line after a completed step is filled. When a status changes, the line draws towards the next step, which turns current as the line arrives. Both change at once under reduced motion.

## Accessibility

- The steps are an ordered list, and the current one has `aria-current="step"`.
- A completed step's check reads as "Completed". In another language, pass the marker its own children.
- In a document, render titles as headings so they can be linked and listed: `<StepsTitle render={<h3 id="install" />}>`.
