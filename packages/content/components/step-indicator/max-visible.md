---
title: "Max Visible"
description: "Keep long sequences compact."
---

`maxVisible` limits how many dots show at once. The visible dots follow the current step, and a smaller dot marks an end that has more. Hidden steps leave the tab order, and each visible one still reports its position in the full count to assistive technology.

Steps can also be added or removed at any time: new dots pop in, removed ones pop out, and the rest slide to their new places. To center the row, use a flex parent or `w-full justify-center` rather than `mx-auto`, which would shift it while its width changes.
