import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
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

export default function ContextMenuIconsExample() {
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
            <CopyButton value="Erbium UI" render={<MenuItem />}>
              <CopyButtonIcon />
              <span>Copy</span>
            </CopyButton>
            <MenuItem>
              <Icon name="scissors" />
              Cut
            </MenuItem>
            <MenuItem>
              <Icon name="clipboard-paste" />
              Paste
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
