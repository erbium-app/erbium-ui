---
title: "Subscriptions"
description: "Billing periods as segments, at three zoom levels."
---

A history is a run of neighbouring spans, told apart by `variant` and `tone`. A `frame` span, placed first, holds the run together, and a `TimelineDivider` marks each new billing cycle inside a span. Changing `unitSize` zooms the track and keeps the date at the middle of the view.
