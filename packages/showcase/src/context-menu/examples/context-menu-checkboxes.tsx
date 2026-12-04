import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuList,
} from "@erbium/ui/components/menu";

export default function ContextMenuCheckboxesExample() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
        <span className="hidden pointer-fine:inline-block">
          Right click here
        </span>
        <span className="hidden pointer-coarse:inline-block">
          Long press here
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <MenuList>
          <MenuGroup>
            <MenuCheckboxItem defaultChecked>
              Show Bookmarks Bar
            </MenuCheckboxItem>
            <MenuCheckboxItem>Show Full URLs</MenuCheckboxItem>
            <MenuCheckboxItem defaultChecked>
              Show Developer Tools
            </MenuCheckboxItem>
          </MenuGroup>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
