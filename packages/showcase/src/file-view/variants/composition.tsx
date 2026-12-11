import {
  FileView,
  FileViewHeader,
  FileViewTitle,
  FileViewActions,
  FileViewContent,
  FileViewCopyButton,
} from "@erbium/ui/blocks/file-view";
import { Button } from "@erbium/ui/components/button";
import { useState } from "react";

import { file } from "#file-view/examples/file";

export default function FileViewCompositionExample() {
  const [wrap, setWrap] = useState(false);

  return (
    <FileView
      file={file}
      options={{ overflow: wrap ? "wrap" : "scroll" }}
      className="w-full"
    >
      <FileViewHeader>
        <FileViewTitle />
        <FileViewActions>
          <Button
            variant="ghost"
            size="xs"
            aria-pressed={wrap}
            onClick={() => {
              setWrap(!wrap);
            }}
          >
            Wrap lines
          </Button>
          <FileViewCopyButton />
        </FileViewActions>
      </FileViewHeader>
      <FileViewContent className="max-h-80" />
    </FileView>
  );
}
