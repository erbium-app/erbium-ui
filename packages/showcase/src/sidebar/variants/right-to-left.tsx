import { DirectionProvider } from "@erbium/ui/components/direction";
import { Icon } from "@erbium/ui/components/icon";
import type { IconProps } from "@erbium/ui/components/icon";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarInset,
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSection,
  SidebarSectionLabel,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const projects: { icon: IconProps["name"]; label: string }[] = [
  { icon: "frame", label: "طراحی" },
  { icon: "pie-chart", label: "فروش و بازاریابی" },
  { icon: "map", label: "سفر و هزینه‌های گردهمایی پاییز" },
];

export default function SidebarRightToLeftExample() {
  const [current, setCurrent] = useState("طراحی");

  return (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="h-full">
        <SidebarRoot className="relative h-full min-h-96 overflow-hidden rounded-lg border contain-layout">
          <SidebarPanel side="right" className="absolute h-full">
            <SidebarNav label="اصلی" className="pt-2">
              <SidebarSection>
                <SidebarSectionLabel>پروژه‌ها</SidebarSectionLabel>
                <SidebarList>
                  {projects.map(({ icon, label }) => (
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
                      <SidebarItemMenu label="کارهای بیشتر">
                        <MenuList>
                          <MenuItem>تغییر نام</MenuItem>
                          <MenuItem variant="error">حذف</MenuItem>
                        </MenuList>
                      </SidebarItemMenu>
                    </SidebarItem>
                  ))}
                </SidebarList>
              </SidebarSection>
            </SidebarNav>
          </SidebarPanel>
          <SidebarInset>
            <header className="flex h-(--sidebar-header-height) items-center gap-related border-b px-2">
              <SidebarTrigger />
              <span className="text-control">{current}</span>
            </header>
          </SidebarInset>
        </SidebarRoot>
      </div>
    </DirectionProvider>
  );
}
