---
title: "Link"
description: "Text that opens a URL or another screen."
---

With `href` alone, a press opens the URL outside the app. For a screen of your app, pass `onPress`, or wrap it in the link of your router:

```tsx
<RouterLink asChild href="/settings">
  <Link>Settings</Link>
</RouterLink>
```
