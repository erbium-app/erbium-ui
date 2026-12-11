import { FileView } from "@erbium/ui/blocks/file-view";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

import { file } from "#file-view/examples/file";

export default function FileViewStatesExample() {
  const [empty, setEmpty] = useState(false);

  return (
    <div className="grid w-full gap-group">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setEmpty(!empty);
        }}
      >
        Toggle empty source
      </Button>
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
