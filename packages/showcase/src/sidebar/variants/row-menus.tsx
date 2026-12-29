import { Toggle } from "@base-ui/react/toggle";
import { Icon } from "@erbium/ui/components/icon";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarItem,
  SidebarItemAction,
  SidebarItemButton,
  SidebarItemContextMenu,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarSection,
} from "@erbium/ui/components/sidebar";

export default function SidebarRowMenusExample() {
  return (
    <div className="flex w-64 flex-col rounded-lg border bg-sidebar py-2 text-sidebar-foreground">
      <SidebarNav label="Documents">
        <SidebarSection>
          <SidebarList>
            <SidebarItem>
              <SidebarItemButton active>
                <Icon name="file-01" />
                <SidebarItemLabel>Action and menu</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemAction
                aria-label="Star"
                render={<Toggle defaultPressed />}
              >
                <Icon name="star" />
              </SidebarItemAction>
              <SidebarItemMenu>
                <MenuList>
                  <MenuItem>Rename</MenuItem>
                  <MenuItem variant="error">Delete</MenuItem>
                </MenuList>
              </SidebarItemMenu>
            </SidebarItem>
            <SidebarItem>
              <SidebarItemButton>
                <Icon name="bookmark-01" />
                <SidebarItemLabel>Separate context menu</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemMenu>
                <MenuList>
                  <MenuItem>Rename</MenuItem>
                </MenuList>
              </SidebarItemMenu>
              <SidebarItemContextMenu>
                <MenuList>
                  <MenuItem>Copy link</MenuItem>
                </MenuList>
              </SidebarItemContextMenu>
            </SidebarItem>
            <SidebarItem>
              <SidebarItemButton>
                <Icon name="folder-01" />
                <SidebarItemLabel>Preview</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemPreview className="w-64">
                <p className="text-control">Design review</p>
                <p className="text-caption text-muted-foreground">
                  Three files, edited yesterday.
                </p>
              </SidebarItemPreview>
            </SidebarItem>
          </SidebarList>
        </SidebarSection>
      </SidebarNav>
    </div>
  );
}
