---
title: "Async Confirm"
story: AsyncConfirm
---

The delete runs a request that fails the first time. While it runs, the button shows a spinner and Escape and Cancel leave the dialog open. The failure stays in the dialog, the button shows "Not deleted", and Delete retries at once. On success the dialog closes and focus returns to the trigger.
