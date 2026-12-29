import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Icon } from "@erbium/ui/components/icon";
import type { IconProps } from "@erbium/ui/components/icon";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import {
  SidebarFooter,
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
  SidebarRail,
  SidebarRoot,
  SidebarSection,
  SidebarSectionAction,
  SidebarSectionContent,
  SidebarSectionLabel,
  SidebarSectionTrigger,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import type {
  SidebarCollapsible,
  SidebarSide,
  SidebarVariant,
} from "@erbium/ui/components/sidebar";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { useRef, useState } from "react";

export interface SidebarExampleProps {
  side?: SidebarSide;
  variant?: SidebarVariant;
  collapsible?: SidebarCollapsible;
  defaultOpen?: boolean;
}

interface Page {
  badge?: number;
  icon: IconProps["name"];
  label: string;
}

const teams = ["Erbium", "Acme Studio"];

const pages: Page[] = [
  { icon: "home-01", label: "Home" },
  { badge: 4, icon: "inbox", label: "Inbox" },
  { icon: "settings-01", label: "Settings" },
];

const initialProjects: Page[] = [
  { icon: "frame", label: "Design Engineering" },
  { icon: "pie-chart", label: "Sales & Marketing" },
  { icon: "map", label: "Travel and expenses for the autumn offsite" },
];

const TeamSwitcher = () => {
  const [team, setTeam] = useState("Erbium");

  return (
    <SidebarList>
      <SidebarItem>
        <Menu>
          <SidebarItemButton render={<MenuTrigger />} size="lg">
            <LogoLoader />
            <SidebarItemLabel>{team}</SidebarItemLabel>
            <RotatingChevron />
          </SidebarItemButton>
          <MenuContent align="start">
            <MenuList>
              <MenuRadioGroup value={team} onValueChange={setTeam}>
                {teams.map((name) => (
                  <MenuRadioItem key={name} value={name}>
                    {name}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuList>
          </MenuContent>
        </Menu>
      </SidebarItem>
    </SidebarList>
  );
};

const UserMenu = () => (
  <SidebarList>
    <SidebarItem>
      <Menu>
        <SidebarItemButton render={<MenuTrigger />} size="lg">
          <Avatar className="rounded-lg">
            <AvatarImage
              src="https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=256&h=256&fit=crop"
              alt=""
            />
            <AvatarFallback className="rounded-lg">AL</AvatarFallback>
          </Avatar>
          <span className="grid min-w-0 flex-1">
            <SidebarItemLabel>Ada Lovelace</SidebarItemLabel>
            <span className="truncate text-metadata text-muted-foreground">
              ada@erbium.app
            </span>
          </span>
          {/* The menu opens upward, so the chevron points up until it does. */}
          <RotatingChevron className="rotate-180 group-aria-expanded/disclosure:rotate-0" />
        </SidebarItemButton>
        <MenuContent align="end" side="top">
          <MenuList>
            <MenuItem>Account</MenuItem>
            <MenuItem>Log out</MenuItem>
          </MenuList>
        </MenuContent>
      </Menu>
    </SidebarItem>
  </SidebarList>
);

export default function SidebarExample({
  side = "left",
  variant = "sidebar",
  collapsible = "icon",
  defaultOpen = true,
}: SidebarExampleProps) {
  const [current, setCurrent] = useState("Home");
  const [projects, setProjects] = useState(initialProjects);
  const created = useRef(initialProjects.length);

  const button = ({ icon, label }: Page) => (
    <SidebarItemButton
      active={current === label}
      onClick={() => {
        setCurrent(label);
      }}
    >
      <Icon name={icon} />
      <SidebarItemLabel>{label}</SidebarItemLabel>
    </SidebarItemButton>
  );

  return (
    // The root and panel fill the viewport by default. These classes keep them in a frame.
    <SidebarRoot
      key={String(defaultOpen)}
      defaultOpen={defaultOpen}
      className="relative h-full min-h-120 overflow-hidden rounded-lg border contain-layout"
    >
      <SidebarPanel
        side={side}
        variant={variant}
        collapsible={collapsible}
        className="absolute h-full"
      >
        <SidebarHeader>
          <TeamSwitcher />
        </SidebarHeader>
        <SidebarNav label="Main">
          <SidebarSection>
            <SidebarSectionLabel>Workspace</SidebarSectionLabel>
            <SidebarList>
              {pages.map((page) => (
                <SidebarItem key={page.label}>
                  {button(page)}
                  {page.badge !== undefined && (
                    <SidebarItemBadge>{page.badge}</SidebarItemBadge>
                  )}
                </SidebarItem>
              ))}
            </SidebarList>
          </SidebarSection>
          <SidebarSection>
            <SidebarSectionTrigger>Projects</SidebarSectionTrigger>
            <SidebarSectionAction
              aria-label="New project"
              onClick={() => {
                created.current += 1;
                setProjects([
                  ...projects,
                  { icon: "folder-01", label: `Project ${created.current}` },
                ]);
              }}
            >
              <Icon name="plus" />
            </SidebarSectionAction>
            <SidebarSectionContent>
              <SidebarList>
                {projects.map((project) => (
                  <SidebarItem key={project.label}>
                    {button(project)}
                    <SidebarItemMenu>
                      <MenuList>
                        <MenuItem>Share</MenuItem>
                        <MenuItem
                          variant="error"
                          onClick={() => {
                            setProjects(
                              projects.filter((item) => item !== project)
                            );
                          }}
                        >
                          Delete
                        </MenuItem>
                      </MenuList>
                    </SidebarItemMenu>
                  </SidebarItem>
                ))}
              </SidebarList>
            </SidebarSectionContent>
          </SidebarSection>
        </SidebarNav>
        <SidebarFooter>
          <UserMenu />
        </SidebarFooter>
        <SidebarRail />
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">{current}</span>
        </header>
      </SidebarInset>
    </SidebarRoot>
  );
}
