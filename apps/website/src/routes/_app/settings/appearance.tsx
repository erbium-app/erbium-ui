import { createFileRoute } from "@tanstack/react-router";

import { SettingsAppearance } from "@/components/settings-appearance";

export const Route = createFileRoute("/_app/settings/appearance")({
  component: SettingsAppearance,
  staticData: { crumb: "Appearance" },
});
