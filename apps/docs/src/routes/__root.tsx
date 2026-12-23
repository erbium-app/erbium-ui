import calSansUrl from "@erbium-ui/fonts/CalSansVF.woff2?url";
import paperMonoUrl from "@erbium-ui/fonts/PaperMonoVF.woff2?url";
import spriteUrl from "@erbium-ui/icons/sprite.svg?url";
import { Feedback } from "@erbium/devtools/feedback";
import { IconSpriteProvider } from "@erbium/ui/components/icon";
import { SkeletonProvider } from "@erbium/ui/components/skeleton";
import { TooltipProvider } from "@erbium/ui/components/tooltip";
import { themeScript } from "@erbium/ui/hooks/use-theme";
import { detectPlatform, HotkeysProvider } from "@tanstack/react-hotkeys";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  ScriptOnce,
  Link,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import { Shell } from "@/components/shell";

import stylesheet from "@/styles.css?url";

// Alchemy supplies the token only to deploy builds; dev and local builds omit the beacon.
const analyticsToken = import.meta.env.PROD
  ? import.meta.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN
  : undefined;

// A live request labels hotkeys for the visitor's platform. Prerendered pages are shared and
// carry no user agent, so they leave it unset: the library renders Linux labels, then the
// client re-renders with the detected platform after hydration.
const readHotkeysPlatform = createIsomorphicFn()
  .server(() => {
    const userAgent = getRequestHeader("user-agent");

    return userAgent === undefined || userAgent === ""
      ? null
      : detectPlatform(userAgent);
  })
  .client(() => null);

const Root = () => {
  const { platform } = Route.useLoaderData();

  return (
    <html className="antialiased" lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="font-sans">
        <ScriptOnce>{themeScript}</ScriptOnce>
        <HotkeysProvider defaultOptions={{ platform: platform ?? undefined }}>
          <IconSpriteProvider href={spriteUrl}>
            <SkeletonProvider>
              <TooltipProvider>
                <Shell>
                  <Outlet />
                </Shell>
              </TooltipProvider>
            </SkeletonProvider>
          </IconSpriteProvider>
        </HotkeysProvider>
        <Feedback appName="Docs" />
        <Scripts />
        {analyticsToken === undefined || analyticsToken === "" ? null : (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: analyticsToken })}
          />
        )}
      </body>
    </html>
  );
};

export const Route = createRootRoute({
  component: Root,
  // The server's answer reaches the client with the page, so hydration uses the same platform.
  loader: () => ({ platform: readHotkeysPlatform() }),
  head: () => ({
    links: [
      {
        rel: "preload",
        href: calSansUrl,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: paperMonoUrl,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { href: stylesheet, rel: "stylesheet" },
      { href: "/favicon.svg", rel: "icon" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      {
        content: "#f7f7f7",
        media: "(prefers-color-scheme: light)",
        name: "theme-color",
      },
      {
        content: "#121212",
        media: "(prefers-color-scheme: dark)",
        name: "theme-color",
      },
      { title: "Erbium UI" },
    ],
  }),
  notFoundComponent: () => (
    <article id="main-content" tabIndex={-1} className="docs-page outline-none">
      <h1 className="text-display">Page not found</h1>
      <Link to="/" className="inline-link">
        Return to documentation
      </Link>
    </article>
  ),
});
