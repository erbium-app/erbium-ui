import { DiffView } from "@erbium/ui/blocks/diff-view";

import { oldFile, newFile } from "#diff-view/examples/files";

export default function DiffViewStatesExample() {
  return (
    <div className="grid w-full gap-section">
      <div className="grid gap-related">
        <p className="text-caption text-muted-foreground">Added file</p>
        <DiffView oldFile={null} newFile={newFile} />
      </div>
      <div className="grid gap-related">
        <p className="text-caption text-muted-foreground">Deleted file</p>
        <DiffView oldFile={oldFile} newFile={null} />
      </div>
      <div className="grid gap-related">
        <p className="text-caption text-muted-foreground">Renamed file</p>
        <DiffView
          oldFile={oldFile}
          newFile={{ ...newFile, name: "welcome.ts" }}
        />
      </div>
      <div className="grid gap-related">
        <p className="text-caption text-muted-foreground">Unchanged file</p>
        <DiffView oldFile={oldFile} newFile={oldFile} />
      </div>
      <div className="grid gap-related">
        <p className="text-caption text-muted-foreground">Empty file</p>
        <DiffView
          oldFile={null}
          newFile={{ contents: "", name: "empty.txt" }}
        />
      </div>
    </div>
  );
}
