import { createFileRoute } from "@tanstack/react-router";

const LegacySettingsSection = () => null;

export const Route = createFileRoute("/_app/settings/$")({
  component: LegacySettingsSection,
});
