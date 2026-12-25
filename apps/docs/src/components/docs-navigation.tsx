import { CardDescription, CardTitle } from "@erbium/ui/components/card";
import {
  SidebarItem,
  SidebarItemBadge,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarSection,
  SidebarSectionLabel,
} from "@erbium/ui/components/sidebar";
import { useSyncExternalStore } from "react";
import { releases } from "virtual:docs-catalog";

import { nativeNavigationGroups, navigationGroups } from "@/content/catalog";
import { releaseDay, wasRecentlyUpdated } from "@/content/release-date";

import type { Platform } from "./platform-tabs";
import { SidebarShowcase } from "./sidebar-showcase";

const currentReleaseDay = () => releaseDay(Date.now());
const builtReleaseDay = () => releases.builtOn;

const subscribeReleaseDay = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);

  return () => {
    window.clearInterval(timer);
  };
};

const RecentlyUpdated = () => (
  <>
    <span aria-hidden="true" className="size-1.5 rounded-full bg-link" />
    <span className="sr-only">Recently updated</span>
  </>
);

// Every page is a leaf, and the home page's path prefixes all the others.
const exactPageMatch = { exact: true };

type NavigationPage = (
  | (typeof nativeNavigationGroups)[number]
  | (typeof navigationGroups)[number]
)["items"][number];

const DocumentationNavLink = ({
  page,
  recentlyUpdated,
}: {
  page: NavigationPage;
  recentlyUpdated: boolean;
}) => {
  const hasPreview = "hasShowcase" in page && page.description.trim() !== "";

  return (
    <SidebarItem>
      <SidebarItemLink to={page.href} activeOptions={exactPageMatch}>
        <SidebarItemLabel>{page.title}</SidebarItemLabel>
      </SidebarItemLink>
      {hasPreview && (
        <SidebarItemPreview className="grid w-72 gap-related overflow-hidden motion-reduce:animate-none">
          {page.hasShowcase && <SidebarShowcase path={page.href} />}
          <div className="grid gap-tight">
            <CardTitle>{page.title}</CardTitle>
            <CardDescription>{page.description}</CardDescription>
          </div>
        </SidebarItemPreview>
      )}
      {recentlyUpdated && (
        <SidebarItemBadge>
          <RecentlyUpdated />
        </SidebarItemBadge>
      )}
    </SidebarItem>
  );
};

/**
 * The page list for one platform. Keyed by platform where it is rendered, so switching platforms
 * replaces the whole navigation instead of reconciling two unrelated lists row by row.
 */
export const DocumentationNavigation = ({
  platform,
}: {
  platform: Platform;
}) => {
  const today = useSyncExternalStore(
    subscribeReleaseDay,
    currentReleaseDay,
    builtReleaseDay
  );

  const groups =
    platform === "native" ? nativeNavigationGroups : navigationGroups;

  return (
    <SidebarNav label="Documentation">
      {groups.map((group) => (
        <SidebarSection key={group.title}>
          <SidebarSectionLabel>{group.title}</SidebarSectionLabel>
          <SidebarList>
            {group.items.map((page) => (
              <DocumentationNavLink
                key={page.href}
                page={page}
                recentlyUpdated={
                  releases.changed[page.href]?.some((day) =>
                    wasRecentlyUpdated(day, today)
                  ) === true
                }
              />
            ))}
          </SidebarList>
        </SidebarSection>
      ))}
    </SidebarNav>
  );
};
