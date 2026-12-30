---
title: "Composed Chart"
description: "Combine a bar and a line on one timeline. Set the mark for each numeric series."
---

## Usage

Combine a bar and a line on one timeline. Set the mark for each numeric series.

```tsx
import { ComposedChart } from "@erbium/ui/charts/composed-chart";

<ComposedChart
  ariaLabel="Orders against target"
  data={data}
  index="month"
  series={[
    { key: "sales", label: "Orders", mark: "bar" },
    { key: "goal", label: "Target", mark: "line" },
  ]}
/>;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
