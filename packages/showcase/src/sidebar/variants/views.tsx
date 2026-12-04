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
  SidebarSectionLabel,
  SidebarTrigger,
  SidebarView,
  SidebarViews,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const appPages = ["Inbox", "Projects"];
const settingsPages = ["Profile", "Members", "Billing"];

/*
 * A full settings page swaps the panel to its own view, with a row back to the app. In an app
 * the view follows the route, and `SidebarBack` takes `to`; here buttons switch it.
 */
export default function SidebarViewsExample() {
  const [view, setView] = useState("app");
  const [page, setPage] = useState("Inbox");

  const open = (next: string, nextView: string) => {
    setPage(next);
    setView(nextView);
  };

  return (
    <SidebarRoot className="relative h-full min-h-96 overflow-hidden rounded-lg border contain-layout">
      <SidebarPanel className="absolute h-full">
        <SidebarViews value={view}>
          <SidebarView value="app">
            <SidebarNav label="Main">
              <SidebarSection>
                <SidebarList>
                  {appPages.map((item) => (
                    <SidebarItem key={item}>
                      <SidebarItemButton
                        active={page === item}
                        onClick={() => {
                          open(item, "app");
                        }}
                      >
                        <SidebarItemLabel>{item}</SidebarItemLabel>
                      </SidebarItemButton>
                    </SidebarItem>
                  ))}
                  <SidebarItem>
                    <SidebarItemButton
                      onClick={() => {
                        open("Profile", "settings");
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
                  open("Inbox", "app");
                }}
              >
                Back to app
              </SidebarBack>
            </SidebarHeader>
            <SidebarNav label="Settings">
              <SidebarSection>
                <SidebarSectionLabel>Settings</SidebarSectionLabel>
                <SidebarList>
                  {settingsPages.map((item) => (
                    <SidebarItem key={item}>
                      <SidebarItemButton
                        active={page === item}
                        onClick={() => {
                          setPage(item);
                        }}
                      >
                        <SidebarItemLabel>{item}</SidebarItemLabel>
                      </SidebarItemButton>
                    </SidebarItem>
                  ))}
                </SidebarList>
              </SidebarSection>
            </SidebarNav>
          </SidebarView>
        </SidebarViews>
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">{page}</span>
        </header>
      </SidebarInset>
    </SidebarRoot>
  );
}
