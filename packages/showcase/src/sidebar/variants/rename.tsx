import { Icon } from "@erbium/ui/components/icon";
import {
  MenuItem,
  MenuList,
  MenuRenameItem,
  MenuSeparator,
} from "@erbium/ui/components/menu";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarItemRename,
  SidebarList,
  SidebarNav,
  SidebarSection,
  SidebarSectionLabel,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const initialChats = [
  { id: "launch", name: "Launch plan" },
  { id: "pricing", name: "Pricing page copy for the spring campaign" },
  { id: "research", name: "Interview notes" },
];

export default function SidebarRenameExample() {
  const [chats, setChats] = useState(initialChats);

  const rename = (id: string, name: string) => {
    setChats((current) =>
      current.map((chat) => (chat.id === id ? { ...chat, name } : chat))
    );
  };

  return (
    <div className="flex w-64 flex-col rounded-lg border bg-sidebar py-2 text-sidebar-foreground">
      <SidebarNav label="Chats">
        <SidebarSection>
          <SidebarSectionLabel>Chats</SidebarSectionLabel>
          <SidebarList>
            {chats.map(({ id, name }) => (
              <SidebarItem key={id} value={id}>
                <SidebarItemButton active={id === "launch"}>
                  <Icon name="file-01" />
                  <SidebarItemLabel>{name}</SidebarItemLabel>
                </SidebarItemButton>
                <SidebarItemRename
                  label="Chat name"
                  maxLength={80}
                  value={name}
                  onRename={(next) => {
                    rename(id, next);
                  }}
                />
                <SidebarItemMenu>
                  <MenuList>
                    <MenuRenameItem />
                    <MenuSeparator />
                    <MenuItem variant="error">Delete</MenuItem>
                  </MenuList>
                </SidebarItemMenu>
              </SidebarItem>
            ))}
          </SidebarList>
        </SidebarSection>
      </SidebarNav>
    </div>
  );
}
