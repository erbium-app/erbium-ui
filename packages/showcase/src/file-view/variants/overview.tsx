import { FileView } from "@erbium/ui/blocks/file-view";

import { file } from "#file-view/examples/file";

export default function FileViewExample() {
  return <FileView file={file} className="w-full" />;
}
