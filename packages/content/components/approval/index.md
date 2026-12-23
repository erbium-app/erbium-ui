---
title: "Approval"
description: "Asks the reader to allow a command or an edit before an agent goes on."
---

## Usage

Import from `@erbium/ui/blocks/approval`. Say what would happen, show the exact command, and give each answer a button. The surface comes from around it, such as a Card.

```tsx
<Approval>
  <ApprovalTitle>Run a command?</ApprovalTitle>
  <ApprovalDescription>It installs a package.</ApprovalDescription>
  <ApprovalCommand>pnpm add zod</ApprovalCommand>
  <ApprovalActions>
    <Button variant="outline" hotkey="Escape" onClick={deny}>
      Deny
    </Button>
    <Button hotkey="Mod+Enter" onClick={allow}>
      Allow once
    </Button>
  </ApprovalActions>
</Approval>
```

Return the promise of each answer from `onClick`: [Button](/docs/components/button) shows it on its way, and says so when it could not be delivered.

## Behavior

- Give it a `key` per request, so each one starts afresh.
- It takes the focus itself when nothing else has it, never one of its answers, so Enter and Space do nothing until the reader moves to a button.
- The second click of a double click and a key held since before it appeared are ignored, as they were meant for the request before.
- Make the key for the safe answer the easy one, such as Escape to deny. A setting such as a permission mode never answers a request that already waits.

## In the composer

Show a request in place of the prompt with [`Composer.Requests`](/docs/blocks/composer#requests). The composer's frame is its surface. It waits for a pause in typing, shows one at a time and keeps the draft. See the [session example](/docs/blocks/composer).
