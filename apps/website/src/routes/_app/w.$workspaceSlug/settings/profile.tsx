import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { SettingsProfile } from "@/components/settings-profile";

const ProfilePage = () => {
  const { account } = useLoaderData({ from: "/_app" });

  return <SettingsProfile user={account.user} />;
};

export const Route = createFileRoute("/_app/w/$workspaceSlug/settings/profile")(
  {
    component: ProfilePage,
    staticData: { crumb: "Profile" },
  }
);
