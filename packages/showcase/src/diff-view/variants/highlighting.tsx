import { DiffView } from "@erbium/ui/blocks/diff-view";
import type { DiffViewOptions } from "@erbium/ui/blocks/diff-view";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";
import { useState } from "react";

import { oldFile, newFile } from "#diff-view/examples/files";

export default function DiffViewHighlightingExample() {
  const [highlight, setHighlight] =
    useState<DiffViewOptions["lineDiffType"]>("word-alt");

  return (
    <div className="grid w-full gap-group">
      <ToggleGroup
        aria-label="Inline change highlighting"
        value={[highlight ?? "word-alt"]}
        onValueChange={(values) => {
          const [value] = values;

          if (value === "word-alt" || value === "char" || value === "none") {
            setHighlight(value);
          }
        }}
        size="sm"
        variant="outline"
      >
        <ToggleGroupItem value="word-alt">Words</ToggleGroupItem>
        <ToggleGroupItem value="char">Characters</ToggleGroupItem>
        <ToggleGroupItem value="none">Lines only</ToggleGroupItem>
      </ToggleGroup>
      <DiffView
        oldFile={oldFile}
        newFile={newFile}
        options={{ lineDiffType: highlight }}
      />
      <DiffView
        oldFile={oldFile}
        newFile={newFile}
        options={{
          diffIndicators: "bars",
          diffStyle: "unified",
          disableLineNumbers: true,
        }}
      />
    </div>
  );
}
