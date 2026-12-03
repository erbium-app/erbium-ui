import spriteUrl from "@erbium/icons/sprite.svg?url";
import { IconSpriteProvider } from "@erbium/ui/components/icon";
import { SkeletonProvider } from "@erbium/ui/components/skeleton";
import { createThemeScript } from "@erbium/ui/hooks/use-theme";
import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  ScriptOnce,
  Scripts,
} from "@tanstack/react-router";

import { migrateSidebarPreferencesScript } from "@/shell/sidebar-preferences";

import stylesheet from "@/styles.css?url";

const themeScript = createThemeScript("erbium-app-theme");

const Root = () => (
  <html className="antialiased" lang="en" suppressHydrationWarning>
    <head>
      <HeadContent />
    </head>
    <body className="font-sans">
      <ScriptOnce>{themeScript}</ScriptOnce>
      <ScriptOnce>{migrateSidebarPreferencesScript}</ScriptOnce>
      <IconSpriteProvider href={spriteUrl}>
        <SkeletonProvider>
          <Outlet />
        </SkeletonProvider>
      </IconSpriteProvider>
      <Scripts />
    </body>
  </html>
);

const NotFound = () => (
  <main className="flex min-h-svh flex-col items-center justify-center gap-related">
    <h1 className="text-title">Page not found</h1>
    <Link to="/" className="text-link">
      Start a new chat
    </Link>
  </main>
);

export const Route = createRootRoute({
  component: Root,
  head: () => ({
    links: [
      { href: stylesheet, rel: "stylesheet" },
      { href: "/favicon.svg", rel: "icon" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "Erbium" },
    ],
  }),
  notFoundComponent: NotFound,
});
