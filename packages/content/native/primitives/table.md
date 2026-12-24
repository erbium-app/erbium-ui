---
title: "Table"
description: "Roles for rows and columns of data."
---

React Native has no table layout. Give each column a width or `flex`.

Use the styled [Table](/docs/native/components/table) for Erbium’s design.

## Anatomy

```tsx
import { Table } from "@erbium-ui/react-native/table";

<Table.Root>
  <Table.Header>
    <Table.Row>
      <Table.Head />
    </Table.Row>
  </Table.Header>
  <Table.Body>
    <Table.Row>
      <Table.Cell />
    </Table.Row>
  </Table.Body>
</Table.Root>;
```
