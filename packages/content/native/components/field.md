---
title: "Field"
description: "Labels, help text, and errors for form controls."
---

A press on the label focuses the control. The error replaces the description while the field is invalid, and screen readers hear both the description and the error with the control. `FieldItem` gives one control in a group its own label.

React Native has no forms to submit, so validate in your own code or form library and pass `invalid`. A rejected submit does not shake.
