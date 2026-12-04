import {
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
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const headings = [
  "Introduction",
  "Installation",
  "Configuring the theme",
  "Composing a sidebar",
  "Accessibility",
  "Frequently asked questions",
];

/*
 * A table of contents on the right of an article. The panel sits on the right in either
 * direction, and its trigger sits at the end of the header.
 */
export default function SidebarTableOfContentsExample() {
  const [section, setSection] = useState("Introduction");

  return (
    <SidebarRoot className="relative h-full min-h-120 overflow-hidden rounded-lg border contain-layout">
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
          <span className="flex-1 text-control">{section}</span>
          <SidebarTrigger />
        </header>
        <div className="p-6 text-body text-muted-foreground">
          The article&apos;s sections are listed on the right.
        </div>
      </SidebarInset>
      <SidebarPanel side="right" className="absolute h-full">
        <SidebarNav label="On this page" className="pt-2">
          <SidebarSection>
            <SidebarSectionLabel>On this page</SidebarSectionLabel>
            <SidebarList>
              {headings.map((heading) => (
                <SidebarItem key={heading} value={heading}>
                  <SidebarItemButton
                    active={section === heading}
                    onClick={() => {
                      setSection(heading);
                    }}
                  >
                    <SidebarItemLabel>{heading}</SidebarItemLabel>
                  </SidebarItemButton>
                </SidebarItem>
              ))}
            </SidebarList>
          </SidebarSection>
        </SidebarNav>
      </SidebarPanel>
    </SidebarRoot>
  );
}
