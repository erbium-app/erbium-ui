---
title: "Model"
story: Model
---

Search by model or provider. Each route keeps its own ID, so a model offered through two accounts can have a different availability on each. Try switching to GPT-5.2 Mini. The effort picker disappears and the context limit changes. Send a prompt to see the settings captured with it. The catalog and usage in this example are simulated.

The example uses a searchable [Select](/docs/components/select) for model routes and a second Select for reasoning. Group routes with `SelectGroup` and `SelectLabel`. Include the provider in each item’s search label and use the route ID as its value. Explain unavailable routes on disabled rows.

The host supplies the selected model's supported levels. Keep a compatible choice across switches and omit explicit effort when the provider decides. Pass the current settings to `Composer.Root` as `data` and read the captured message when sending.
