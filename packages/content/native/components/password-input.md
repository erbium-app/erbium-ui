---
title: "Password Input"
description: "A password field with a button to show or hide the password."
---

It takes its name, hint and invalid state from the [Field](/docs/native/components/field) around it. Pass `autoComplete="new-password"` where people choose a password, so the phone offers to make one.

Inside a scrolling screen, set `keyboardShouldPersistTaps="handled"` on the scroll view. Otherwise the first press on the button only closes the keyboard.

React Native has no forms to submit, so a shown password stays visible until it is hidden. To hide it yourself, control `revealed`.
