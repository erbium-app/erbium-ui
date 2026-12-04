import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
} from "@erbium/ui/components/menu";

export default function ContextMenuErrorExample() {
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
            <MenuItem>
              <Icon name="pencil" />
              Edit
            </MenuItem>
            <MenuItem>
              <Icon name="share-01" />
              Share
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem variant="error">
              <Icon name="trash" />
              Delete
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
