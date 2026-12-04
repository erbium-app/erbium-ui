import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { MenuGroup, MenuItem, MenuList } from "@erbium/ui/components/menu";

export default function ContextMenuSidesExample() {
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-group">
      <ContextMenu>
        <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
          <span className="hidden pointer-fine:inline-block">
            Right click (top)
          </span>
          <span className="hidden pointer-coarse:inline-block">
            Long press (top)
          </span>
        </ContextMenuTrigger>
        <ContextMenuContent side="top">
          <MenuList>
            <MenuGroup>
              <MenuItem>Back</MenuItem>
              <MenuItem>Forward</MenuItem>
              <MenuItem>Reload</MenuItem>
            </MenuGroup>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
      <ContextMenu>
        <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
          <span className="hidden pointer-fine:inline-block">
            Right click (right)
          </span>
          <span className="hidden pointer-coarse:inline-block">
            Long press (right)
          </span>
        </ContextMenuTrigger>
        <ContextMenuContent side="right">
          <MenuList>
            <MenuGroup>
              <MenuItem>Back</MenuItem>
              <MenuItem>Forward</MenuItem>
              <MenuItem>Reload</MenuItem>
            </MenuGroup>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
      <ContextMenu>
        <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
          <span className="hidden pointer-fine:inline-block">
            Right click (bottom)
          </span>
          <span className="hidden pointer-coarse:inline-block">
            Long press (bottom)
          </span>
        </ContextMenuTrigger>
        <ContextMenuContent side="bottom">
          <MenuList>
            <MenuGroup>
              <MenuItem>Back</MenuItem>
              <MenuItem>Forward</MenuItem>
              <MenuItem>Reload</MenuItem>
            </MenuGroup>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
      <ContextMenu>
        <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
          <span className="hidden pointer-fine:inline-block">
            Right click (left)
          </span>
          <span className="hidden pointer-coarse:inline-block">
            Long press (left)
          </span>
        </ContextMenuTrigger>
        <ContextMenuContent side="left">
          <MenuList>
            <MenuGroup>
              <MenuItem>Back</MenuItem>
              <MenuItem>Forward</MenuItem>
              <MenuItem>Reload</MenuItem>
            </MenuGroup>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
