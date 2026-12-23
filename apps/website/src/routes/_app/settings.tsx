import { createFileRoute, Outlet } from "@tanstack/react-router";

const SettingsLayout = () => <Outlet />;

export const Route = createFileRoute("/_app/settings")({
  component: SettingsLayout,
  staticData: { crumb: "Settings" },
});
