import {
  FileTree,
  useFileTree,
  FileTreeHeader,
  FileTreeTitle,
  FileTreeActions,
  FileTreeContent,
} from "@erbium/ui/blocks/file-tree";
import { Button } from "@erbium/ui/components/button";

import { paths } from "#file-tree/examples/paths";

export default function FileTreeCompositionExample() {
  const { model } = useFileTree({ paths, initialExpansion: 1, search: true });

  return (
    // A sidebar-coloured column, as the tree would sit in an editor's sidebar.
    <div className="flex w-80 flex-col bg-sidebar p-3 text-sidebar-foreground">
      <FileTree model={model} aria-label="Project files">
        <FileTreeHeader>
          <FileTreeTitle>Project files</FileTreeTitle>
          <FileTreeActions>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                model.openSearch();
              }}
            >
              Find file
            </Button>
          </FileTreeActions>
        </FileTreeHeader>
        <FileTreeContent className="h-96" />
      </FileTree>
    </div>
  );
}
