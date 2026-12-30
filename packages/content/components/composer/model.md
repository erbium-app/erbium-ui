---
title: "Model"
story: Model
---

Search by model or provider. Each route keeps its own ID, so a model offered through two accounts can have a different availability on each. Try switching to GPT-5.2 Mini. The effort picker disappears and the context limit changes. Send a prompt to see the settings captured with it. The catalog and usage in this example are simulated.

The example uses a searchable [Select](/docs/components/select) for model routes and a second Select for reasoning. Group routes with `SelectGroup` and `SelectLabel`. Include the provider in each item’s search label and use the route ID as its value. Explain unavailable routes on disabled rows.

The host supplies the selected model's supported levels. Keep a compatible choice across switches and omit explicit effort when the provider decides. Pass the current settings to `Composer.Root` as `data` and read the captured message when sending.

While the reply runs, queue a follow-up and switch models. The queued row keeps its original model and effort. Choose **Edit** to bring back the prompt and its settings. If another draft is in progress, the stash keeps it with its own model and reasoning level. They return together after you queue the edit. A full stash prevents overwriting another unfinished draft. Attachments need a host that can restore their uploads before editing.

Use `Composer.Queue`’s `detail` to display the captured choices and `onEdit` to restore them. Keep the `data` object stable until a choice changes so an unrelated render during submission does not look like a new draft.
