---
title: "Input"
description: "A single-line field for text entry."
---

## Usage

```tsx
import { Input } from "@erbium/ui/components/input";
```

```tsx
<Input />
```

For passwords, use [Password Input](/docs/components/password-input) instead of `type="password"`.

## Normalizing edits

Pass a pure `normalize(value: string) => string` function to format typed or pasted text. Both `onChange` and Base UI's `onValueChange(value, eventDetails)` receive the edited value. For controlled inputs, store that value directly. During IME composition the draft passes through unchanged until the user commits it.

```tsx
<Input
  aria-label="Project code"
  normalize={(value) => value.toUpperCase()}
  value={code}
  onValueChange={setCode}
/>
```

Choose a function that gives the same result when applied twice. The input also formats the text before the caret to keep the selection in place. Initial values and values supplied by the parent are left alone.

### Slugs

Use `SlugInput` for lowercase ASCII identifiers. It disables autocapitalization, autocorrection, and spellcheck. For other writing systems, supply a normalizer that preserves the characters you need.

```tsx
import { SlugInput, slugify } from "@erbium/ui/components/input";
import { InputGroup, InputGroupInput } from "@erbium/ui/components/input-group";

<>
  <SlugInput aria-label="Workspace ID" />
  <InputGroup>
    <InputGroupInput aria-label="Project ID" normalize={slugify} />
  </InputGroup>
</>;
```

`slugify` lowercases text, turns whitespace and underscores into hyphens, removes characters outside `a-z`, `0-9`, and `-`, and collapses repeated hyphens. It drops a leading hyphen and keeps a trailing one so you can start another word. Use `field.SlugField` in a [form](/docs/components/form) and validate the finished identifier with Effect Schema on both client and server.
