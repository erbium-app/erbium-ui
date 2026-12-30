---
title: "Profit/Loss Line"
description: "Use signed values to show gains and losses around zero."
---

## Usage

Use signed values to show gains and losses around zero.

```tsx
import { ProfitLossLine } from "@erbium/ui/charts/profit-loss-line";

<ProfitLossLine
  ariaLabel="Monthly net change"
  data={data}
  index="month"
  series={[{ key: "sales", label: "Orders" }]}
/>;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
