---
title: "Truncate"
description: "Cut off text that runs out of room with an ellipsis or a fade."
---

Long labels, titles and file names end in an ellipsis or fade out when they run out of room. CSS does the cutting, so the server's HTML is already the final text. The [unstyled Truncate](/docs/react/truncate) in `@erbium-ui/react` reports whether anything was cut, so the fade and the tooltip show only for text that is.

**Import:** `@erbium/ui/components/truncate`

## Usage

```tsx
import { Truncate, TruncateMiddle } from "@erbium/ui/components/truncate";
```

```tsx
<Truncate>{project.name}</Truncate>
<Truncate variant="fade">{project.name}</Truncate>
<Truncate lines={2}>{summary}</Truncate>
<TruncateMiddle text={file.name} />
```

Truncate needs a bounded width: a flex child, or a block in a container of known width. It renders a block `<span>`. Pass `render` for another element, such as a heading.

## Choose the look

| Text | Use |
| --- | --- |
| A title or a label in running layout | `Truncate`, the ellipsis |
| A row with trailing controls, such as a sidebar row with a menu | `Truncate variant="fade"` |
| A preview of a longer text | `Truncate lines={2}` |
| A file name or an identifier, whose end tells it apart | `TruncateMiddle` |

The fade eases out over the last `2rem` of the line, at the inline end in either direction. Set `--truncate-fade-size` to change its length. It applies only while the text is cut off, so short labels keep their last letters.

## Tooltip

`tooltip` shows the whole text in a tooltip while it is cut off, and nothing while it fits. Pass tooltip content props, such as `{ side: "inline-end" }`, to place it. The text is in the page either way, so screen readers read it in full without the tooltip.

## API

### Truncate

| Prop                | Type                              | Default      |
| ------------------- | --------------------------------- | ------------ |
| `variant`           | `"ellipsis" \| "fade"`            | `"ellipsis"` |
| `lines`             | `number`                          | `1`          |
| `tooltip`           | `boolean \| TooltipContent props` |              |
| `onTruncatedChange` | `(truncated: boolean) => void`    |              |

### TruncateMiddle

| Prop | Type | Default |
| --- | --- | --- |
| `text` | `string` |  |
| `end` | `number` | The extension and 5 characters, or 8 characters |
| `variant` | `"ellipsis" \| "fade"` | `"ellipsis"` |
| `tooltip` | `boolean \| TooltipContent props` |  |
| `onTruncatedChange` | `(truncated: boolean) => void` |  |

The end keeps a set number of characters, so it never moves as the width changes.

Both set `data-truncated` while the text is cut off, and `data-variant`.
