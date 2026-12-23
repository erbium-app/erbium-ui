import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { SettingsMembers } from "@/components/settings-members";
import { callApi } from "@/http/client";

const MembersPage = () => {
  const members = Route.useLoaderData();
  const { workspace } = useLoaderData({ from: "/_app/w/$workspaceSlug" });
  const { account } = useLoaderData({ from: "/_app" });

  return (
    <SettingsMembers
      workspace={workspace}
      members={members}
      currentUserId={account.user.id}
    />
  );
};

export const Route = createFileRoute("/_app/w/$workspaceSlug/settings/members")(
  {
    component: MembersPage,
    loader: async ({ params }) =>
      await callApi((api) =>
        api.workspaces.members({ params: { slug: params.workspaceSlug } })
      ),
    staticData: { crumb: "Members" },
  }
);
