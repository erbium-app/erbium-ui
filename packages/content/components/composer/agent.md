---
title: "Agent"
story: Agent
---

Attach a file or drop it into the draft. Open the [Context Meter](/docs/blocks/context-meter) to inspect the sample conversation’s token usage. Submit a task, and the button becomes Stop until the simulated agent is done. This one has no queue, so the next task waits in the box.

Choose **My laptop** or **Cloud chat** before sending. The build server stays visible while offline. After the first task, the destination stays fixed for the conversation. These computers are simulated.

Import `ComposerComputer` from `@erbium/ui/blocks/composer-computer`. Pass the authorized `computers`, the selected ID as `value` and an `onValueChange` handler. Omit the handler for a fixed destination. Use `null` for an unselected destination. Each computer has an `id`, a `label`, an `online` flag and an optional `kind` of `computer`, `laptop`, `server` or `cloud`.

Capture the destination in `Composer.Root`’s `data`. The host checks access, model compatibility and file permissions before committing a change and again before dispatch. If the computer goes offline or disappears, keep the draft and block delivery until the destination is ready or the user chooses another one.
