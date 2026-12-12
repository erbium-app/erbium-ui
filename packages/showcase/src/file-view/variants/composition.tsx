import {
  FileView,
  FileViewHeader,
  FileViewTitle,
  FileViewActions,
  FileViewContent,
  FileViewCopyButton,
} from "@erbium/ui/blocks/file-view";
import { Toggle } from "@erbium/ui/components/toggle";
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
          <Toggle pressed={wrap} onPressedChange={setWrap} size="xs">
            Wrap lines
          </Toggle>
          <FileViewCopyButton />
        </FileViewActions>
      </FileViewHeader>
      <FileViewContent className="max-h-80" />
    </FileView>
  );
}
