---
title: "Live Line Chart"
description: "Pass time in Unix seconds and append a value for each reading. Set window in seconds or pause at the last reading."
---

## Usage

Pass time in Unix seconds and append a value for each reading. Set window in seconds or pause at the last reading.

```tsx
import { LiveLineChart } from "@erbium/ui/charts/live-line-chart";

<LiveLineChart ariaLabel="Requests per second" data={data} paused />;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
