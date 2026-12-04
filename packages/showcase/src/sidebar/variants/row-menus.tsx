import { Icon } from "@erbium/ui/components/icon";
import {
  MenuEmpty,
  MenuItem,
  MenuList,
  MenuSearch,
  MenuSeparator,
} from "@erbium/ui/components/menu";
import {
  SidebarItem,
  SidebarItemAction,
  SidebarItemButton,
  SidebarItemContextMenu,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarList,
  SidebarNav,
  SidebarSection,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const folders = ["Drafts", "Reviews", "Planning", "Research", "Archive"];

/*
 * Each row composes its own trailing parts. Hover a row, or reach it with Tab, to show them;
 * right-click or long-press a row for its context menu.
 */
export default function SidebarRowMenusExample() {
  const [current, setCurrent] = useState("Quarterly report");
  const [starred, setStarred] = useState(true);

  // The current row, and a press that makes a row current.
  const rowProps = (label: string) => ({
    active: current === label,
    onClick: () => {
      setCurrent(label);
    },
  });

  return (
    <div className="flex w-64 flex-col rounded-lg border bg-sidebar py-2 text-sidebar-foreground">
      <SidebarNav label="Documents">
        <SidebarSection>
          <SidebarList>
            {/* One action and the shared menu, which right-click opens too. */}
            <SidebarItem value="report">
              <SidebarItemButton {...rowProps("Quarterly report")}>
                <Icon name="file-01" />
                <SidebarItemLabel>Quarterly report</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemAction
                aria-label={starred ? "Unstar" : "Star"}
                aria-pressed={starred}
                onClick={() => {
                  setStarred((value) => !value);
                }}
              >
                <Icon name="star" />
              </SidebarItemAction>
              <SidebarItemMenu>
                <MenuList>
                  <MenuItem>Rename</MenuItem>
                  <MenuItem>Duplicate</MenuItem>
                  <MenuSeparator />
                  <MenuItem variant="error">Delete</MenuItem>
                </MenuList>
              </SidebarItemMenu>
            </SidebarItem>
            {/* A searchable menu for a long list of actions. */}
            <SidebarItem value="review">
              <SidebarItemButton {...rowProps("Design review")}>
                <Icon name="folder-01" />
                <SidebarItemLabel>Design review</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemMenu searchable>
                <MenuSearch placeholder="Move to…" />
                <MenuEmpty>No folders found.</MenuEmpty>
                <MenuList>
                  {folders.map((folder) => (
                    <MenuItem key={folder}>Move to {folder}</MenuItem>
                  ))}
                </MenuList>
              </SidebarItemMenu>
            </SidebarItem>
            {/* Different content on right-click than behind ⋯. */}
            <SidebarItem value="notes">
              <SidebarItemButton
                {...rowProps("Release notes for the spring update")}
              >
                <Icon name="bookmark-01" />
                <SidebarItemLabel>
                  Release notes for the spring update
                </SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemMenu>
                <MenuList>
                  <MenuItem>Rename</MenuItem>
                  <MenuItem>Share</MenuItem>
                </MenuList>
              </SidebarItemMenu>
              <SidebarItemContextMenu>
                <MenuList>
                  <MenuItem>Open in new window</MenuItem>
                  <MenuItem>Copy link</MenuItem>
                </MenuList>
              </SidebarItemContextMenu>
            </SidebarItem>
            {/* Right-click only: no ⋯ in the row. */}
            <SidebarItem value="archive">
              <SidebarItemButton {...rowProps("Archive")}>
                <Icon name="archive" />
                <SidebarItemLabel>Archive</SidebarItemLabel>
              </SidebarItemButton>
              <SidebarItemContextMenu>
                <MenuList>
                  <MenuItem>Empty archive</MenuItem>
                </MenuList>
              </SidebarItemContextMenu>
            </SidebarItem>
          </SidebarList>
        </SidebarSection>
      </SidebarNav>
    </div>
  );
}
