---
title: "Gantt Chart"
description: "Provide task IDs, names, start and end dates. Progress ranges from zero to one and dependencies reference preceding task IDs."
---

## Usage

Provide task IDs, names, start and end dates. Progress ranges from zero to one and dependencies reference preceding task IDs.

```tsx
import { GanttChart } from "@erbium/ui/charts/gantt-chart";

<GanttChart ariaLabel="Release timeline" data={data} />;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
