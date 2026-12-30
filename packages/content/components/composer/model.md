---
title: "Model"
story: Model
---

Search by model or provider. Each route keeps its own ID, so a model offered through two accounts can have a different availability on each. Try switching to GPT-5.2 Mini. The effort picker disappears and the context limit changes. Send a prompt to see the settings captured with it. The catalog and usage in this example are simulated.

Import `ComposerModel` and `ComposerReasoning` from `@erbium/ui/blocks/composer-model`. Both use a controlled [Select](/docs/components/select) with `items`, `value` and `onValueChange`. Give each item a stable string `value` and a `label`. Model items also accept `provider`, `icon` and a short `detail`, such as the reason a route is disabled. Pass an empty list to hide either control.

The host supplies the selected model's supported levels. Keep a compatible choice across switches and omit explicit effort when the provider decides. Pass the current settings to `Composer.Root` as `data` and read the captured message when sending.
