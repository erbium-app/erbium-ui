---
title: "Tool Calls"
description: "Commands that run one after another through every OpenCode tool state."
---

An OpenCode tool entry is one part whose `state.status` moves through `streaming` (partial JSON input), `running` (parsed input and progress `metadata`), then `completed` or `error`. A running call is a plain row; a finished or failed one opens to its output or its error message.
