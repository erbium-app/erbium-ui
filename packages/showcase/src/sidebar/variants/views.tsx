import { Icon } from "@erbium/ui/components/icon";
import {
  SidebarBack,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSection,
  SidebarTrigger,
  SidebarView,
  SidebarViews,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

export default function SidebarViewsExample() {
  const [view, setView] = useState("app");

  return (
    <SidebarRoot className="relative h-full min-h-96 overflow-hidden rounded-lg border contain-layout">
      <SidebarPanel className="absolute h-full">
        <SidebarViews value={view}>
          <SidebarView value="app">
            <SidebarNav label="Main">
              <SidebarSection>
                <SidebarList>
                  <SidebarItem>
                    <SidebarItemButton active>
                      <Icon name="inbox" />
                      <SidebarItemLabel>Inbox</SidebarItemLabel>
                    </SidebarItemButton>
                  </SidebarItem>
                  <SidebarItem>
                    <SidebarItemButton
                      onClick={() => {
                        setView("settings");
                      }}
                    >
                      <Icon name="settings-01" />
                      <SidebarItemLabel>Settings</SidebarItemLabel>
                    </SidebarItemButton>
                  </SidebarItem>
                </SidebarList>
              </SidebarSection>
            </SidebarNav>
          </SidebarView>
          <SidebarView value="settings">
            <SidebarHeader>
              <SidebarBack
                onClick={() => {
                  setView("app");
                }}
              >
                Back to app
              </SidebarBack>
            </SidebarHeader>
            <SidebarNav label="Settings">
              <SidebarSection>
                <SidebarList>
                  <SidebarItem>
                    <SidebarItemButton active>
                      <Icon name="user" />
                      <SidebarItemLabel>Profile</SidebarItemLabel>
                    </SidebarItemButton>
                  </SidebarItem>
                </SidebarList>
              </SidebarSection>
            </SidebarNav>
          </SidebarView>
        </SidebarViews>
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">
            {view === "app" ? "Inbox" : "Profile"}
          </span>
        </header>
      </SidebarInset>
    </SidebarRoot>
  );
}
