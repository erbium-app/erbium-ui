---
title: "Radial Chart"
description: "Use a category index and one or more numeric series for a repeating cycle."
---

## Usage

Use a category index and one or more numeric series for a repeating cycle.

```tsx
import { RadialChart } from "@erbium/ui/charts/radial-chart";

<RadialChart
  ariaLabel="Hourly requests"
  data={data}
  index="hour"
  series={[{ key: "count", label: "Requests" }]}
/>;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
