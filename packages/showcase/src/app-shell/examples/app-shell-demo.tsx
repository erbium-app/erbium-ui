import {
  AppShell,
  AppShellActions,
  AppShellBreadcrumbs,
  AppShellContent,
  AppShellHeader,
} from "@erbium/ui/blocks/app-shell";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import { MenuItem, MenuList } from "@erbium/ui/components/menu";
import {
  SidebarBack,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarItem,
  SidebarItemBadge,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarItemMenu,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRail,
  SidebarSection,
  SidebarSectionAction,
  SidebarSectionContent,
  SidebarSectionTrigger,
  SidebarView,
  SidebarViews,
} from "@erbium/ui/components/sidebar";
import type { SidebarCollapsible } from "@erbium/ui/components/sidebar";
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useLocation,
} from "@tanstack/react-router";
import { useMemo } from "react";

// Each project waits this long for its data, as a slow API would.
const loadTime = 600;

interface Project {
  id: string;
  name: string;
}

interface ShellContext {
  collapsible: SidebarCollapsible;
}

// The example's router is not registered, so its hooks read through typed selectors.
const selectCollapsible = (context: ShellContext) => context.collapsible;
const selectProject = (data: { project: Project }) => data.project;

const selectView = (location: { pathname: string }) =>
  location.pathname.startsWith("/settings") ? "settings" : "app";

const projects: readonly [Project, ...Project[]] = [
  { id: "atlas", name: "Atlas redesign" },
  { id: "beacon", name: "Beacon onboarding" },
  { id: "comet", name: "Comet billing" },
];

const wait = async (ms: number) => {
  // Browsers have no promise-based timer, so the delay wraps `setTimeout`.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const Page = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col gap-group p-6">{children}</div>
);

// The brand as the apps show it: the mark at its own size beside the name, centred over the
// rows' icons.
const Brand = () => (
  <span className="inline-flex items-center gap-related text-subtitle font-semibold text-foreground">
    <LogoLoader />
    Erbium
  </span>
);

const AppNavigation = () => (
  <SidebarNav label="Main">
    <SidebarSection>
      <SidebarList>
        <SidebarItem>
          <SidebarItemLink to="/" activeOptions={{ exact: true }}>
            <Icon name="inbox" />
            <SidebarItemLabel>Inbox</SidebarItemLabel>
          </SidebarItemLink>
          <SidebarItemBadge>4</SidebarItemBadge>
        </SidebarItem>
        <SidebarItem>
          <SidebarItemLink to="/settings">
            <Icon name="settings-01" />
            <SidebarItemLabel>Settings</SidebarItemLabel>
          </SidebarItemLink>
        </SidebarItem>
      </SidebarList>
    </SidebarSection>
    <SidebarSection>
      <SidebarSectionTrigger>Projects</SidebarSectionTrigger>
      <SidebarSectionAction aria-label="New project">
        <Icon name="plus" />
      </SidebarSectionAction>
      <SidebarSectionContent>
        <SidebarList>
          {projects.map((project) => (
            <SidebarItem key={project.id} value={project.id}>
              <SidebarItemLink
                to="/projects/$projectId"
                params={{ projectId: project.id }}
              >
                <SidebarItemLabel>{project.name}</SidebarItemLabel>
              </SidebarItemLink>
              <SidebarItemMenu>
                <MenuList>
                  <MenuItem>Rename</MenuItem>
                  <MenuItem>Share</MenuItem>
                  <MenuItem variant="error">Archive</MenuItem>
                </MenuList>
              </SidebarItemMenu>
            </SidebarItem>
          ))}
        </SidebarList>
      </SidebarSectionContent>
    </SidebarSection>
  </SidebarNav>
);

const SettingsNavigation = () => (
  <>
    <SidebarHeader>
      <SidebarBack to="/">Back to app</SidebarBack>
    </SidebarHeader>
    <SidebarNav label="Settings">
      <SidebarSection>
        <SidebarList>
          <SidebarItem>
            <SidebarItemLink to="/settings" activeOptions={{ exact: true }}>
              <SidebarItemLabel>General</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
          <SidebarItem>
            <SidebarItemLink to="/settings/members">
              <SidebarItemLabel>Members</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
        </SidebarList>
      </SidebarSection>
    </SidebarNav>
  </>
);

/* Settings pages swap the sidebar to their own view, with a row back to the app. */
const Navigation = ({ collapsible }: { collapsible: SidebarCollapsible }) => {
  const view = useLocation({ select: selectView });

  return (
    <SidebarPanel variant="inset" collapsible={collapsible} className="h-full">
      <SidebarHeader>
        <Brand />
      </SidebarHeader>
      <SidebarViews value={view}>
        <SidebarView value="app">
          <AppNavigation />
        </SidebarView>
        <SidebarView value="settings">
          <SettingsNavigation />
        </SidebarView>
      </SidebarViews>
      <SidebarFooter>
        <span className="px-2 text-control-sm text-muted-foreground">
          ada@erbium.app
        </span>
      </SidebarFooter>
      <SidebarRail />
    </SidebarPanel>
  );
};

const ProjectActions = () => (
  <Button variant="outline" size="sm">
    <Icon name="share-01" />
    Share
  </Button>
);

const Shell = (): React.ReactElement => {
  const collapsible = shellRoute.useRouteContext({
    select: selectCollapsible,
  });

  return (
    // The frame fills its container, at least 36rem tall. In an app, the shell fills the viewport.
    <div className="relative flex h-full min-h-144 w-full flex-col overflow-hidden rounded-lg border contain-layout">
      <AppShell storageKey={null} className="h-auto min-h-0 flex-1">
        <Navigation collapsible={collapsible} />
        <SidebarInset>
          <AppShellHeader>
            <AppShellBreadcrumbs />
            <AppShellActions />
          </AppShellHeader>
          <AppShellContent>
            <Outlet />
          </AppShellContent>
        </SidebarInset>
      </AppShell>
    </div>
  );
};

const ProjectPage = (): React.ReactElement => {
  const project = projectRoute.useLoaderData({ select: selectProject });

  return (
    <Page>
      <p className="text-body">{project.name} is on track.</p>
    </Page>
  );
};

const rootRoute = createRootRouteWithContext<ShellContext>()({
  component: Outlet,
});

const shellRoute = createRoute({
  component: Shell,
  getParentRoute: () => rootRoute,
  id: "shell",
});

const inboxRoute = createRoute({
  component: () => (
    <Page>
      <p className="text-body">Four unread messages.</p>
    </Page>
  ),
  getParentRoute: () => shellRoute,
  path: "/",
  staticData: { crumb: "Inbox" },
});

const projectsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "projects",
  staticData: { crumb: "Projects" },
});

const projectsIndexRoute = createRoute({
  component: () => (
    <Page>
      <ul className="flex flex-col gap-related">
        {projects.map((project) => (
          <li key={project.id}>
            <Link
              to="/projects/$projectId"
              params={{ projectId: project.id }}
              className="text-link underline-offset-4 hover:underline"
            >
              {project.name}
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  ),
  getParentRoute: () => projectsRoute,
  path: "/",
});

const projectRoute = createRoute({
  component: ProjectPage,
  getParentRoute: () => projectsRoute,
  // Returning `crumb` names the route from its data, so the header shows the project's name.
  loader: async ({ params }) => {
    await wait(loadTime);

    const project =
      projects.find(({ id }) => id === params.projectId) ?? projects[0];

    return { crumb: project.name, project };
  },
  path: "$projectId",
  staticData: { actions: ProjectActions },
});

const settingsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "settings",
  staticData: { crumb: "Settings" },
});

const generalSettingsRoute = createRoute({
  component: () => (
    <Page>
      <p className="text-body">Workspace name and region.</p>
    </Page>
  ),
  getParentRoute: () => settingsRoute,
  path: "/",
});

const membersRoute = createRoute({
  component: () => (
    <Page>
      <p className="text-body">Three members.</p>
    </Page>
  ),
  getParentRoute: () => settingsRoute,
  path: "members",
  staticData: { crumb: "Members" },
});

const routeTree = rootRoute.addChildren([
  shellRoute.addChildren([
    inboxRoute,
    projectsRoute.addChildren([projectsIndexRoute, projectRoute]),
    settingsRoute.addChildren([generalSettingsRoute, membersRoute]),
  ]),
]);

export default function AppShellExample({
  collapsible = "offcanvas",
}: {
  /** `none` keeps the sidebar open on desktop, as on a documentation site. */
  collapsible?: SidebarCollapsible;
}) {
  const router = useMemo(
    () =>
      createRouter({
        context: { collapsible },
        defaultPreload: "intent",
        history: createMemoryHistory({ initialEntries: ["/projects/atlas"] }),
        routeTree,
      }),
    [collapsible]
  );

  return <RouterProvider router={router} />;
}
