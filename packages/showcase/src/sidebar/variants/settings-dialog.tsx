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
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const panes: { icon: IconProps["name"]; label: string }[] = [
  { icon: "user", label: "Profile" },
  { icon: "bell", label: "Notifications" },
  { icon: "building-02", label: "Members" },
];

export default function SidebarSettingsDialogExample() {
  const [current, setCurrent] = useState("Profile");

  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline">Open settings</Button>}
      />
      <DialogPanel className="flex h-112 flex-row gap-0 p-0 sm:max-w-2xl">
        <div className="flex w-52 shrink-0 flex-col bg-sidebar carve-end">
          <SidebarNav label="Settings" className="py-2">
            <SidebarSection>
              <SidebarList>
                {panes.map(({ icon, label }) => (
                  <SidebarItem key={label}>
                    <SidebarItemButton
                      active={current === label}
                      onClick={() => {
                        setCurrent(label);
                      }}
                    >
                      <Icon name={icon} />
                      <SidebarItemLabel>{label}</SidebarItemLabel>
                    </SidebarItemButton>
                  </SidebarItem>
                ))}
              </SidebarList>
            </SidebarSection>
          </SidebarNav>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-tight p-6">
          <DialogTitle>{current}</DialogTitle>
          <DialogDescription>
            Settings for {current.toLowerCase()} appear here.
          </DialogDescription>
        </div>
      </DialogPanel>
    </Dialog>
  );
}
