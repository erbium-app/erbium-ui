import { Icon } from "@erbium/ui/components/icon";
import {
  SidebarItem,
  SidebarItemBadge,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
  SidebarNav,
  SidebarSection,
  SidebarSectionAction,
  SidebarSectionContent,
  SidebarSectionLabel,
  SidebarSectionTrigger,
} from "@erbium/ui/components/sidebar";
import { useState } from "react";

const teams = ["Design", "Engineering", "Marketing"];
const archived = ["Spring launch", "Offsite 2025"];

/*
 * A labelled section, a collapsible one with an action that shows while the section is
 * hovered, and one that starts collapsed.
 */
export default function SidebarSectionsExample() {
  const [current, setCurrent] = useState("Inbox");

  const row = (label: string, badge?: number) => (
    <SidebarItem key={label} value={label}>
      <SidebarItemButton
        active={current === label}
        onClick={() => {
          setCurrent(label);
        }}
      >
        <SidebarItemLabel>{label}</SidebarItemLabel>
      </SidebarItemButton>
      {badge !== undefined && <SidebarItemBadge>{badge}</SidebarItemBadge>}
    </SidebarItem>
  );

  return (
    <div className="flex w-64 flex-col rounded-lg border bg-sidebar py-2 text-sidebar-foreground">
      <SidebarNav label="Workspace">
        <SidebarSection>
          <SidebarSectionLabel>Personal</SidebarSectionLabel>
          <SidebarList>
            {row("Inbox", 12)}
            {row("Drafts")}
          </SidebarList>
        </SidebarSection>
        <SidebarSection>
          <SidebarSectionTrigger>Your teams</SidebarSectionTrigger>
          <SidebarSectionAction aria-label="New team">
            <Icon name="plus" />
          </SidebarSectionAction>
          <SidebarSectionContent>
            <SidebarList>{teams.map((team) => row(team))}</SidebarList>
          </SidebarSectionContent>
        </SidebarSection>
        <SidebarSection defaultOpen={false}>
          <SidebarSectionTrigger>Archived</SidebarSectionTrigger>
          <SidebarSectionContent>
            <SidebarList>{archived.map((item) => row(item))}</SidebarList>
          </SidebarSectionContent>
        </SidebarSection>
      </SidebarNav>
    </div>
  );
}
