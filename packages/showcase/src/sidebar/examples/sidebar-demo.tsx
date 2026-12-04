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
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSeparator,
  MenuShortcut,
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
import { useState } from "react";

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

const teams = [
  { name: "Erbium", plan: "Enterprise" },
  { name: "Acme Studio", plan: "Startup" },
  { name: "Evil Corp.", plan: "Free" },
];

const platform = [
  { icon: "home-01", label: "Home" },
  { badge: 4, icon: "inbox", label: "Inbox" },
  { icon: "bot", label: "Models" },
  { icon: "book-open-01", label: "Documentation" },
  { icon: "settings-01", label: "Settings" },
] satisfies Page[];

const projects = [
  { icon: "frame", label: "Design Engineering" },
  { icon: "pie-chart", label: "Sales & Marketing" },
  { icon: "map", label: "Travel and expenses for the autumn offsite" },
] satisfies Page[];

const secondary = [
  { icon: "lifebuoy", label: "Support" },
  { icon: "send", label: "Feedback" },
] satisfies Page[];

/* The team switcher: a row whose main control opens a menu. */
const TeamSwitcher = () => {
  const [team, setTeam] = useState(teams[0]?.name ?? "");

  return (
    <SidebarList>
      <SidebarItem>
        <Menu>
          <SidebarItemButton render={<MenuTrigger />} size="lg">
            <LogoLoader />
            <span className="grid min-w-0 flex-1">
              <SidebarItemLabel>{team}</SidebarItemLabel>
              <span className="truncate text-metadata text-muted-foreground">
                {teams.find(({ name }) => name === team)?.plan}
              </span>
            </span>
            <RotatingChevron />
          </SidebarItemButton>
          <MenuContent align="start" className="min-w-56">
            <MenuList>
              <MenuGroup>
                <MenuLabel>Teams</MenuLabel>
                {teams.map(({ name }, index) => (
                  <MenuItem
                    key={name}
                    onClick={() => {
                      setTeam(name);
                    }}
                  >
                    {name}
                    <MenuShortcut>⌘{index + 1}</MenuShortcut>
                  </MenuItem>
                ))}
              </MenuGroup>
              <MenuSeparator />
              <MenuItem>
                <Icon name="plus" />
                Add team
              </MenuItem>
            </MenuList>
          </MenuContent>
        </Menu>
      </SidebarItem>
    </SidebarList>
  );
};

/* The signed-in user, with account actions behind the row. */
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
          {/* The menu opens upward, so the chevron points up and turns down while open. */}
          <RotatingChevron className="rotate-180 group-aria-expanded/disclosure:rotate-0" />
        </SidebarItemButton>
        <MenuContent align="end" side="top" className="min-w-56">
          <MenuList>
            <MenuItem>
              <Icon name="sparkles" />
              Upgrade to Pro
            </MenuItem>
            <MenuSeparator />
            <MenuItem>
              <Icon name="badge-check" />
              Account
            </MenuItem>
            <MenuItem>
              <Icon name="credit-card" />
              Billing
            </MenuItem>
            <MenuItem>
              <Icon name="bell" />
              Notifications
            </MenuItem>
            <MenuSeparator />
            <MenuItem>
              <Icon name="log-out" />
              Log out
            </MenuItem>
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
  const [projectList, setProjectList] = useState<Page[]>(projects);

  const rowProps = (label: string) => ({
    active: current === label,
    onClick: () => {
      setCurrent(label);
    },
  });

  const row = ({ badge, icon, label }: Page) => (
    <SidebarItem key={label} value={label}>
      <SidebarItemButton {...rowProps(label)}>
        <Icon name={icon} />
        <SidebarItemLabel>{label}</SidebarItemLabel>
      </SidebarItemButton>
      {badge !== undefined && <SidebarItemBadge>{badge}</SidebarItemBadge>}
    </SidebarItem>
  );

  return (
    // The root fills the viewport by default. Here it fills its container, at least 30rem
    // tall, and the panel is positioned inside it instead of against the viewport.
    <SidebarRoot
      key={String(defaultOpen)}
      defaultOpen={defaultOpen}
      className="relative h-full min-h-120 overflow-hidden rounded-lg border contain-layout"
    >
      <SidebarPanel
        side={side}
        variant={variant}
        collapsible={collapsible}
        // The panel is fixed to the viewport by default; this one stays in the frame.
        className="absolute h-full"
      >
        <SidebarHeader>
          <TeamSwitcher />
        </SidebarHeader>
        <SidebarNav label="Main">
          <SidebarSection>
            <SidebarSectionLabel>Platform</SidebarSectionLabel>
            <SidebarList>{platform.map(row)}</SidebarList>
          </SidebarSection>
          <SidebarSection>
            <SidebarSectionTrigger>Projects</SidebarSectionTrigger>
            {/* Rows animate in and out as projects are added and deleted. */}
            <SidebarSectionAction
              aria-label="New project"
              onClick={() => {
                setProjectList([
                  ...projectList,
                  {
                    icon: "folder-01",
                    label: `Untitled project ${projectList.length + 1}`,
                  },
                ]);
              }}
            >
              <Icon name="plus" />
            </SidebarSectionAction>
            <SidebarSectionContent>
              <SidebarList>
                {projectList.map((project) => (
                  <SidebarItem key={project.label} value={project.label}>
                    <SidebarItemButton {...rowProps(project.label)}>
                      <Icon name={project.icon} />
                      <SidebarItemLabel>{project.label}</SidebarItemLabel>
                    </SidebarItemButton>
                    {/* Shown from ⋯ and from a right-click or long-press on the row. */}
                    <SidebarItemMenu>
                      <MenuList>
                        <MenuItem>
                          <Icon name="folder-open" />
                          View project
                        </MenuItem>
                        <MenuItem>
                          <Icon name="share-01" />
                          Share project
                        </MenuItem>
                        <MenuSeparator />
                        <MenuItem
                          variant="error"
                          onClick={() => {
                            setProjectList(
                              projectList.filter(
                                ({ label }) => label !== project.label
                              )
                            );
                          }}
                        >
                          <Icon name="trash" />
                          Delete project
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
          <SidebarList>{secondary.map(row)}</SidebarList>
          <UserMenu />
        </SidebarFooter>
        <SidebarRail />
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">{current}</span>
        </header>
        <div className="p-6 text-body text-muted-foreground">
          Three projects are on track.
        </div>
      </SidebarInset>
    </SidebarRoot>
  );
}
