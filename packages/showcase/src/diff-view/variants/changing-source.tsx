import { DiffView } from "@erbium/ui/blocks/diff-view";
import { Button } from "@erbium/ui/components/button";
import { useToggle } from "@erbium/ui/hooks/use-toggle";

import { oldFile, newFile } from "#diff-view/examples/files";

export default function DiffViewChangingSourceExample() {
  const [reversed, toggleReversed] = useToggle();

  return (
    <div className="grid w-full gap-group">
      <Button
        className="w-fit"
        size="sm"
        variant="outline"
        onClick={toggleReversed}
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
