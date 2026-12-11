import { DiffView } from "@erbium/ui/blocks/diff-view";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

import { oldFile, newFile } from "#diff-view/examples/files";

export default function DiffViewChangingSourceExample() {
  const [reversed, setReversed] = useState(false);

  return (
    <div className="grid w-full gap-group">
      <Button
        className="w-fit"
        size="sm"
        variant="outline"
        onClick={() => {
          setReversed(!reversed);
        }}
      >
        Swap file versions
      </Button>
      <DiffView
        oldFile={reversed ? newFile : oldFile}
        newFile={reversed ? oldFile : newFile}
      />
    </div>
  );
}
