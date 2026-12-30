---
title: "Choropleth Chart"
description: "Provide a GeoJSON FeatureCollection with named features. The example uses synthetic regions. Set properties.value for the choropleth color scale."
---

## Usage

Provide a GeoJSON FeatureCollection with named features. The example uses synthetic regions. Set properties.value for the choropleth color scale.

```tsx
import { ChoroplethChart } from "@erbium/ui/charts/choropleth-chart";

<ChoroplethChart ariaLabel="Sample geographic regions" data={data} />;
```

See [Chart](/docs/charts/chart) for shared conventions and [React Chart](/docs/react/chart) for the primitive.
