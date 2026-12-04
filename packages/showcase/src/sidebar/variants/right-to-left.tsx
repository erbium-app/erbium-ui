import { DirectionProvider } from "@erbium/ui/components/direction";
import { Icon } from "@erbium/ui/components/icon";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemBadge,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSection,
  SidebarSectionContent,
  SidebarSectionTrigger,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const projects = ["طراحی", "فروش و بازاریابی", "سفر و هزینه‌های گردهمایی پاییز"];

/*
 * A right-to-left sidebar on the right. Rows, the fade at the end of a label and the trailing
 * controls follow the direction. Mod+B toggles it.
 */
export default function SidebarRightToLeftExample() {
  const [current, setCurrent] = useState("صندوق ورودی");

  // The current row, and a press that makes a row current.
  const rowProps = (label: string) => ({
    active: current === label,
    onClick: () => {
      setCurrent(label);
    },
  });

  return (
    <DirectionProvider direction="rtl">
      <div dir="rtl" className="h-full">
        <SidebarRoot className="relative h-full min-h-120 overflow-hidden rounded-lg border contain-layout">
          <SidebarPanel side="right" className="absolute h-full">
            <SidebarHeader>
              <span className="inline-flex items-center gap-related text-subtitle font-semibold whitespace-nowrap text-foreground">
                <LogoLoader />
                اربیوم
              </span>
            </SidebarHeader>
            <SidebarNav label="اصلی">
              <SidebarSection>
                <SidebarList>
                  <SidebarItem>
                    <SidebarItemButton {...rowProps("صندوق ورودی")}>
                      <Icon name="inbox" />
                      <SidebarItemLabel>صندوق ورودی</SidebarItemLabel>
                    </SidebarItemButton>
                    <SidebarItemBadge>۴</SidebarItemBadge>
                  </SidebarItem>
                </SidebarList>
              </SidebarSection>
              <SidebarSection>
                <SidebarSectionTrigger>پروژه‌ها</SidebarSectionTrigger>
                <SidebarSectionContent>
                  <SidebarList>
                    {projects.map((project) => (
                      <SidebarItem key={project} value={project}>
                        <SidebarItemButton {...rowProps(project)}>
                          <SidebarItemLabel>{project}</SidebarItemLabel>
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
                </SidebarSectionContent>
              </SidebarSection>
            </SidebarNav>
          </SidebarPanel>
          <SidebarInset>
            <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
              <span className="text-control">{current}</span>
            </header>
          </SidebarInset>
        </SidebarRoot>
      </div>
    </DirectionProvider>
  );
}
