import { createFileRoute } from "@tanstack/react-router";

const LegacySettingsIndex = () => null;

export const Route = createFileRoute("/_app/settings/")({
  component: LegacySettingsIndex,
});
