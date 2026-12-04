import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui/components/dialog";
import { Icon } from "@erbium/ui/components/icon";
import type { IconProps } from "@erbium/ui/components/icon";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
  SidebarNav,
  SidebarSection,
  SidebarSectionLabel,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const groups = [
  {
    label: "Account",
    panes: [
      { icon: "user", label: "Profile" },
      { icon: "bell", label: "Notifications" },
    ],
  },
  {
    label: "Workspace",
    panes: [
      { icon: "settings-01", label: "General" },
      { icon: "building-02", label: "Members" },
    ],
  },
] satisfies {
  label: string;
  panes: { icon: IconProps["name"]; label: string }[];
}[];

/*
 * The sidebar's navigation parts work without a panel: here they list a settings dialog's
 * panes, and the open pane is the current row.
 */
export default function SidebarSettingsDialogExample() {
  const [pane, setPane] = useState("Profile");

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline">Open settings</Button>}
      />
      <DialogPanel className="flex h-112 flex-row gap-0 p-0 sm:max-w-2xl">
        <div className="flex w-52 shrink-0 flex-col bg-sidebar carve-end">
          <SidebarNav label="Settings" className="py-2">
            {groups.map((group) => (
              <SidebarSection key={group.label}>
                <SidebarSectionLabel>{group.label}</SidebarSectionLabel>
                <SidebarList>
                  {group.panes.map((item) => (
                    <SidebarItem key={item.label} value={item.label}>
                      <SidebarItemButton
                        active={pane === item.label}
                        onClick={() => {
                          setPane(item.label);
                        }}
                      >
                        <Icon name={item.icon} />
                        <SidebarItemLabel>{item.label}</SidebarItemLabel>
                      </SidebarItemButton>
                    </SidebarItem>
                  ))}
                </SidebarList>
              </SidebarSection>
            ))}
          </SidebarNav>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-tight p-6">
          <DialogTitle>{pane}</DialogTitle>
          <DialogDescription>
            Settings for {pane.toLowerCase()} appear here.
          </DialogDescription>
        </div>
      </DialogPanel>
    </Dialog>
  );
}
