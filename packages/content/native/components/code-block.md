---
title: "Code Block"
description: "Code as it was written, on a surface of its own."
---

Lines do not wrap; they scroll sideways. `title` names the file or the language. The code is not highlighted.

React Native has no clipboard of its own. Pass `onCopy` to show a copy button, for example with `expo-clipboard`:

```tsx
<CodeBlock
  code={code}
  onCopy={async (text) => {
    await setStringAsync(text);
  }}
/>
```
