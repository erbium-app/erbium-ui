---
title: "Tag validation"
description: "Accept only valid tags, cap how many there are, and shake on a refusal."
---

`validate` accepts or refuses each normalized tag, and `max` caps the count. A refused address stays in the input so it can be fixed, the field shakes, and the live region says why. Pass `onReject` to react to a refusal as well. The placeholder hides once the invites are full, and the description counts them.
