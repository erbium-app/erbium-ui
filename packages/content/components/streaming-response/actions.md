---
title: "Actions"
description: "Copy and retry a finished response, or stop one that is still arriving."
---

`StreamingResponseActions` appears only once the response has finished. While text can still arrive it holds its place, invisible and out of reach, so nothing moves when the response ends. It reads the status from the surrounding `StreamingResponse`; for the actions on a message in a chat, pass the same status to [`MessageActions`](/docs/components/message).
