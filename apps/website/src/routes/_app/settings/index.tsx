import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/settings/")({
  loader: () => {
    throw redirect({ replace: true, to: "/settings/profile" });
  },
});
