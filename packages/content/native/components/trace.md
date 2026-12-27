---
title: "Trace"
description: "Show the status of each session item."
---

Render a row for each item in `view.items`. Pass `row` unchanged. The label includes the status, with a fallback for unknown items. Use both attempt ID and item ID for the key.

Use `<Trace><TraceItem row={row} /></Trace>`.
