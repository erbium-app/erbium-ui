import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { callApi } from "@/http/client";
import { readLastWorkspace } from "@/shell/sidebar-cookies";

const SettingsLayout = () => <Outlet />;

// Personal settings now live under the active workspace's settings route. Keep old links working
// by resolving the remembered workspace and redirecting to the matching settings page.
export const Route = createFileRoute("/_app/settings")({
  beforeLoad: async ({ location }) => {
    const account = await callApi((api) => api.account.me());
    const last = readLastWorkspace();

    const workspace =
      account.workspaces.find((item) => item.slug === last) ??
      account.workspaces[0];

    if (workspace === undefined) {
      throw redirect({ replace: true, to: "/" });
    }

    const section = location.pathname.replace(/^\/settings\/?/u, "");

    throw redirect({
      params: { workspaceSlug: workspace.slug },
      replace: true,
      to:
        section === "appearance"
          ? "/w/$workspaceSlug/settings/appearance"
          : "/w/$workspaceSlug/settings/profile",
    });
  },
  component: SettingsLayout,
  staticData: { crumb: "Settings" },
});
