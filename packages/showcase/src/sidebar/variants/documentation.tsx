import { Input } from "@erbium/ui/components/input";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import {
  Menu,
  MenuContent,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@erbium/ui/components/menu";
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
  SidebarSection,
  SidebarSectionLabel,
  SidebarTrigger,
} from "@erbium/ui/components/sidebar";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { useState } from "react";

const versions = ["1.2.0", "1.1.0", "1.0.0"];

const groups = [
  {
    label: "Getting started",
    pages: ["Installation", "Project structure"],
  },
  {
    label: "Building your application",
    pages: ["Routing", "Data fetching", "Rendering", "Caching", "Styling"],
  },
  {
    label: "API reference",
    pages: ["Components", "File conventions", "Functions"],
  },
];

/*
 * A documentation site's sidebar: a version switcher and a search field above labelled
 * sections. The panel never collapses on desktop and is a sheet on mobile.
 */
export default function SidebarDocumentationExample() {
  const [version, setVersion] = useState(versions[0] ?? "");
  const [page, setPage] = useState("Routing");
  const [query, setQuery] = useState("");

  const matches = (title: string) =>
    title.toLowerCase().includes(query.trim().toLowerCase());

  return (
    <SidebarRoot className="relative h-full min-h-120 overflow-hidden rounded-lg border contain-layout">
      <SidebarPanel collapsible="none" className="absolute h-full">
        <SidebarHeader>
          <SidebarList>
            <SidebarItem>
              <Menu>
                <SidebarItemButton render={<MenuTrigger />} size="lg">
                  <LogoLoader />
                  <span className="grid min-w-0 flex-1">
                    <SidebarItemLabel>Documentation</SidebarItemLabel>
                    <span className="truncate text-metadata text-muted-foreground">
                      v{version}
                    </span>
                  </span>
                  <RotatingChevron />
                </SidebarItemButton>
                <MenuContent align="start" className="min-w-56">
                  <MenuList>
                    <MenuRadioGroup value={version} onValueChange={setVersion}>
                      {versions.map((item) => (
                        <MenuRadioItem key={item} value={item}>
                          v{item}
                        </MenuRadioItem>
                      ))}
                    </MenuRadioGroup>
                  </MenuList>
                </MenuContent>
              </Menu>
            </SidebarItem>
          </SidebarList>
          <Input
            type="search"
            aria-label="Search the docs"
            placeholder="Search the docs…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </SidebarHeader>
        <SidebarNav label="Documentation">
          {groups.map((group) => {
            const pages = group.pages.filter(matches);

            return pages.length === 0 ? null : (
              <SidebarSection key={group.label}>
                <SidebarSectionLabel>{group.label}</SidebarSectionLabel>
                <SidebarList>
                  {pages.map((title) => (
                    <SidebarItem key={title} value={title}>
                      <SidebarItemButton
                        active={page === title}
                        onClick={() => {
                          setPage(title);
                        }}
                      >
                        <SidebarItemLabel>{title}</SidebarItemLabel>
                      </SidebarItemButton>
                    </SidebarItem>
                  ))}
                </SidebarList>
              </SidebarSection>
            );
          })}
        </SidebarNav>
      </SidebarPanel>
      <SidebarInset>
        <header className="flex h-(--sidebar-header-height) shrink-0 items-center gap-related border-b px-2">
          <SidebarTrigger />
          <span className="text-control">{page}</span>
        </header>
        <div className="p-6 text-body text-muted-foreground">
          Version {version} of the guide.
        </div>
      </SidebarInset>
    </SidebarRoot>
  );
}
