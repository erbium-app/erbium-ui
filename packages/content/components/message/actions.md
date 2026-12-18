---
title: "Actions"
story: Actions
---

Put actions on a message in `MessageActions`, one `MessageAction` each, such as copy, retry, edit, fork or feedback. The row is a toolbar: it takes one Tab stop and the arrow keys move between actions, so a long transcript doesn't add a stop per button. `label` names the action for assistive technology and is its tooltip. The first tooltip waits 400ms so a pointer crossing the row doesn't trigger one, then the next ones open at once, without animating, while the pointer stays among the actions.

A disabled action stays in the row and stays focusable, so the row keeps its size and the tooltip can still say what the action is. Disable actions while a reply streams rather than adding them when it ends. For a copy action, render a [`CopyButton`](/docs/blocks/copy-button) with `render`.
