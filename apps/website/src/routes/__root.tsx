import calSansUrl from "@erbium-ui/fonts/CalSansVF.woff2?url";
import paperMonoUrl from "@erbium-ui/fonts/PaperMonoVF.woff2?url";
import spriteUrl from "@erbium-ui/icons/sprite.svg?url";
import { Feedback } from "@erbium/devtools/feedback";
import { LightboxProvider } from "@erbium/ui/blocks/lightbox";
import { DrawerIndent, DrawerProvider } from "@erbium/ui/components/drawer";
import { IconSpriteProvider } from "@erbium/ui/components/icon";
import { SkeletonProvider } from "@erbium/ui/components/skeleton";
import { Toaster } from "@erbium/ui/components/toast";
import { TooltipProvider } from "@erbium/ui/components/tooltip";
import { createThemeScript } from "@erbium/ui/hooks/use-theme";
import { detectPlatform, HotkeysProvider } from "@tanstack/react-hotkeys";
import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  ScriptOnce,
  Scripts,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import stylesheet from "@/styles.css?url";

const themeScript = createThemeScript("erbium-app-theme");

// Labels hotkeys for the visitor's platform on the server. Without a user agent, the library
// renders Linux labels, then the client re-renders with the detected platform after hydration.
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
                {/* App-wide, so pages outside the shell, such as Not found, have them too. */}
                <DrawerProvider>
                  <LightboxProvider>
                    <DrawerIndent>
                      <Outlet />
                    </DrawerIndent>
                  </LightboxProvider>
                  <Toaster />
                </DrawerProvider>
              </TooltipProvider>
            </SkeletonProvider>
          </IconSpriteProvider>
        </HotkeysProvider>
        <Feedback appName="Website" />
        <Scripts />
      </body>
    </html>
  );
};

const NotFound = () => (
  <main className="flex min-h-svh flex-col items-center justify-center gap-related">
    <h1 className="text-title">Page not found</h1>
    <Link to="/" className="inline-link">
      Start a new chat
    </Link>
  </main>
);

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
      {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      },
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
      { title: "Erbium" },
    ],
  }),
  notFoundComponent: NotFound,
});
