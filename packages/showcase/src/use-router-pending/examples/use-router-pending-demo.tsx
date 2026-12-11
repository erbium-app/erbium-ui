import { buttonVariants } from "@erbium/ui/classes/button";
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { useMemo } from "react";

// Each page waits this long for its data, as a slow API would.
const loadTime = 900;

const wait = async (ms: number) => {
  // Browsers have no promise-based timer, so the delay wraps `setTimeout`.
  // oxlint-disable-next-line promise/avoid-new
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const pages = [
  { title: "Reports", to: "/" },
  { title: "Invoices", to: "/invoices" },
  { title: "Settings", to: "/settings" },
] as const;

const Shell = () => {
  const navigating = useRouterPending();

  return (
    <div className="flex w-80 max-w-full flex-col gap-group">
      <header className="flex items-center gap-group">
        <LogoLoader loading={navigating} delay={150} label="Loading page" />
        <nav aria-label="Workspace" className="flex gap-related">
          {pages.map(({ title, to }) => (
            <Link
              key={to}
              to={to}
              className={buttonVariants({ size: "sm", variant: "ghost" })}
            >
              {title}
            </Link>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  );
};

const rootRoute = createRootRoute({ component: Shell });

const routeTree = rootRoute.addChildren(
  pages.map(({ title, to }) =>
    createRoute({
      component: () => <h3 className="text-subtitle">{title}</h3>,
      getParentRoute: () => rootRoute,
      loader: async () => {
        await wait(loadTime);
      },
      path: to,
    })
  )
);

export default function UseRouterPendingExample() {
  const router = useMemo(
    () =>
      createRouter({
        // Keeps the current page on screen while the next one loads.
        defaultPendingMs: Number.POSITIVE_INFINITY,
        history: createMemoryHistory({ initialEntries: ["/"] }),
        routeTree,
      }),
    []
  );

  return <RouterProvider router={router} />;
}
