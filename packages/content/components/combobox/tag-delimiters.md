---
title: "Tag delimiters"
description: "End tags with spaces, commas, or semicolons, and normalize each one."
---

`delimiters` lists what ends a tag as it is typed. Here a space, a comma, or a semicolon finishes a topic, and a pasted list splits on them and on line breaks and tabs, so a column copied from a spreadsheet becomes one tag per cell.

`normalize` turns each candidate into its tag before it is checked. This one drops a leading `#` and lowercases, so `#React` and `react` are the same topic and the second is refused as a duplicate.
