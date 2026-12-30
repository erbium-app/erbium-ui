---
title: "Sankey Chart"
description: "Name each node. A link references its source and target by zero-based index and carries a positive value."
---

## Usage

Name each node. A link references its source and target by zero-based index and carries a positive value.

```tsx
import { SankeyChart } from "@erbium/ui/charts/sankey-chart";

<SankeyChart ariaLabel="Allocation of operating income" data={data} />;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
