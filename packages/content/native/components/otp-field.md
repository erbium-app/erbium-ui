---
title: "OTP Field"
description: "Enter and verify a one-time code."
---

One text input covers all the slots, so pasting and codes from messages work as in any input. A press always continues at the end of the code; a single slot in the middle cannot be edited by itself.

`groups` parts the slots. To compose them yourself, give each `OTPFieldInput` its `index`. Props for the text input, such as `autoComplete="off"` for a code that no message brings, go in `inputProps`.

`validation` takes the state your form library keeps for the field, and success shows only while the code equals `verifiedValue`. A wrong code does not shake.
