import { FileView } from "@erbium/ui/blocks/file-view";
import { Toggle } from "@erbium/ui/components/toggle";
import { useState } from "react";

import { file } from "#file-view/examples/file";

export default function FileViewStatesExample() {
  const [empty, setEmpty] = useState(false);

  return (
    <div className="grid w-full gap-group">
      <Toggle
        pressed={empty}
        onPressedChange={setEmpty}
        size="sm"
        variant="outline"
      >
        Empty source
      </Toggle>
      <FileView file={{ ...file, contents: empty ? "" : file.contents }} />
      <FileView
        file={{
          contents: "Plaintext remains readable and copyable.",
          name: "notes.txt",
        }}
      />
    </div>
  );
}
