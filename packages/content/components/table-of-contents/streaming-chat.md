---
title: "Streaming Chat"
story: StreamingChat
---

Select **Stream reply** to start a simulated assistant response. The outline follows headings as Streaming Response renders them. Scroll the transcript or pick a section while the reply is still arriving. A heading keeps its link as its text grows. On desktop, open the outline from the tick rail beside the stream controls. On wide screens, the inline outline beside the transcript tracks the same section. On narrow screens, **In this reply** opens the outline in a drawer.

The example uses `useTableOfContentsHeadings` on the rendered response and gives the TOC root the transcript viewport as its scroll container. Both navigation views read entries from that root as they arrive.
