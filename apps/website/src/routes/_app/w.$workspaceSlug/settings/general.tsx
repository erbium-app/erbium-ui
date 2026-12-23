import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { SettingsGeneral } from "@/components/settings-general";

const GeneralPage = () => {
  const { workspace } = useLoaderData({ from: "/_app/w/$workspaceSlug" });

  return <SettingsGeneral workspace={workspace} />;
};

export const Route = createFileRoute("/_app/w/$workspaceSlug/settings/general")(
  {
    component: GeneralPage,
    staticData: { crumb: "General" },
  }
);
