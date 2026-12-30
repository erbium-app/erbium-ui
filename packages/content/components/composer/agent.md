---
title: "Agent"
story: Agent
---

Attach a file or drop it into the draft. Open the [Context Meter](/docs/blocks/context-meter) to inspect the sample conversation’s token usage. Submit a task, and the button becomes Stop until the simulated agent is done. This one has no queue, so the next task waits in the box.

Choose **My laptop** or **Cloud chat** before sending. The build server stays visible while offline. After the first task, the destination stays fixed for the conversation. These computers are simulated.

The example uses a [Select](/docs/components/select) for authorized destinations. Disable offline rows, show their status with a badge and switch to a static label once the host confirms the destination.

Capture the destination in `Composer.Root`’s `data`. The host checks access, model compatibility and file permissions before committing a change and again before dispatch. If the computer goes offline or disappears, keep the draft and block delivery until the destination is ready or the user chooses another one.
