---
title: "Composer"
description: "Pass `view`, `capabilities` and `onAction` to `useSessionComposer`."
---

Pass `view`, `capabilities` and `onAction` to `useSessionComposer`. Call `submit(prompt)` for a message or steer. Render a stop control only when `stop` is defined. The root provides the layout.

The styled `Composer.Root` runs the hook for you. Supply controlled `value` and `onValueChange`. Pass `onQueue` for local follow-ups. Approval and input controls emit decisions and replies. Clear the draft after acceptance.
