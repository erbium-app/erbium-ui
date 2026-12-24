---
title: "Accordion"
description: "Sections that open and close under their headers."
---

Use the styled [Accordion](/docs/native/components/accordion) for Erbium’s design.

## Anatomy

```tsx
import { Accordion } from "@erbium-ui/react-native/accordion";

<Accordion.Root>
  <Accordion.Item value="shipping">
    <Accordion.Header>
      <Accordion.Trigger />
    </Accordion.Header>
    <Accordion.Panel />
  </Accordion.Item>
</Accordion.Root>;
```
