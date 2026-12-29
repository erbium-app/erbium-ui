import { Icon } from "@erbium/ui/components/icon";
import type { IconProps } from "@erbium/ui/components/icon";
import {
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSearch,
  SidebarSearchEmpty,
  SidebarSearchGroup,
  SidebarSearchInput,
  SidebarSearchResults,
  SidebarSection,
  SidebarSectionLabel,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

interface Row {
  icon?: IconProps["name"];
  keywords?: string[];
  label: string;
}

const sections: { label: string; pages: (Row & { settings: Row[] })[] }[] = [
  {
    label: "Account",
    pages: [
      {
        icon: "user",
        label: "Profile",
        settings: [
          { keywords: ["login"], label: "Email address" },
          { keywords: ["login", "security"], label: "Password" },
        ],
      },
      {
        icon: "bell",
        label: "Notifications",
        settings: [{ label: "Weekly summary" }, { label: "Mentions" }],
      },
    ],
  },
  {
    label: "Workspace",
    pages: [
      {
        icon: "credit-card",
        label: "Billing",
        settings: [{ label: "Plan" }, { label: "Invoices" }],
      },
    ],
  },
];

export default function SidebarSearchExample() {
  const [current, setCurrent] = useState("Profile");

  const row = ({ icon, keywords, label }: Row) => (
    <SidebarItem key={label} keywords={keywords}>
      <SidebarItemButton
        active={current === label}
        onClick={() => {
          setCurrent(label);
        }}
      >
        {icon !== undefined && <Icon name={icon} />}
        <SidebarItemLabel>{label}</SidebarItemLabel>
      </SidebarItemButton>
    </SidebarItem>
  );

  return (
    <SidebarRoot className="relative h-full min-h-96 overflow-hidden rounded-lg border contain-layout">
      <SidebarPanel className="absolute h-full">
        <SidebarSearch>
          <SidebarHeader>
            <SidebarSearchInput label="Search settings" />
          </SidebarHeader>
          <SidebarNav label="Settings">
            {sections.map((section) => (
              <SidebarSection key={section.label}>
                <SidebarSectionLabel>{section.label}</SidebarSectionLabel>
                <SidebarList>
                  {section.pages.map((page) => (
                    <SidebarSearchGroup key={page.label}>
                      {row(page)}
                      <SidebarSearchResults aria-label={`On ${page.label}`}>
                        {page.settings.map(row)}
                      </SidebarSearchResults>
                    </SidebarSearchGroup>
                  ))}
                </SidebarList>
              </SidebarSection>
            ))}
            <SidebarSearchEmpty>No settings found</SidebarSearchEmpty>
          </SidebarNav>
        </SidebarSearch>
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">{current}</span>
        </header>
      </SidebarInset>
    </SidebarRoot>
  );
}
