import { FileTree, useFileTree } from "@erbium/ui/blocks/file-tree";
import { useState } from "react";

import { paths } from "#file-tree/examples/paths";

export default function FileTreeExample() {
  const [selected, setSelected] = useState<readonly string[]>([]);

  const { model } = useFileTree({
    initialExpansion: "open",
    onSelectionChange: setSelected,
    paths,
  });

  return (
    <div className="grid w-80 gap-group">
      <FileTree model={model} aria-label="Workspace files" />
      <p className="text-caption text-muted-foreground" aria-live="polite">
        {selected.length ? selected.join(", ") : "Select a file or directory."}
      </p>
    </div>
  );
}
