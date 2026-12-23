import { renderHook } from "@testing-library/react";
import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { createBlockEditorExtensions } from "#editor/presets/block";

import { useEditorHeadingsSource } from "./source";

describe("editor outline performance", () => {
  it("measures typing with a subscribed outline", () => {
    const editor = new Editor({
      extensions: createBlockEditorExtensions(),
      content: {
        type: "doc",
        content: Array.from({ length: 1600 }, (_, index) => ({
          type: index % 20 === 0 ? "heading" : "paragraph",
          content: [{ type: "text", text: "Draft paragraph with some text." }],
        })),
      },
    });

    const { result } = renderHook(() => useEditorHeadingsSource(editor));
    const unsubscribe = result.current.subscribe(() => {});

    try {
      const times = [];

      for (let index = 0; index < 120; index += 1) {
        const start = performance.now();
        editor.view.dispatch(editor.state.tr.insertText("a", 70));

        if (index >= 20) {
          times.push(performance.now() - start);
        }
      }

      const sorted = times.toSorted((a, b) => a - b);

      if (process.env.EDITOR_BENCH === "1") {
        process.stdout.write(
          `Outline dispatch p50/p95 (ms) ${sorted[49]} / ${sorted[94]}\n`
        );
      }

      const [, entry] = result.current.getSnapshot();

      expect(entry && result.current.getElement(entry.id)?.tagName).toBe("H1");
      expect(result.current.getSnapshot()).toHaveLength(80);
    } finally {
      unsubscribe();
      editor.destroy();
    }
  });
});
