import { createFileRoute, Outlet } from "@tanstack/react-router";

const WorkspaceSettingsLayout = () => <Outlet />;

export const Route = createFileRoute("/_app/w/$workspaceSlug/settings")({
  component: WorkspaceSettingsLayout,
  staticData: { crumb: "Settings" },
});
