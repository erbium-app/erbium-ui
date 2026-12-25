import { ThemeToggle } from "@erbium/ui/blocks/theme-toggle";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import { SidebarFooter } from "@erbium/ui/components/sidebar";
import { releases } from "virtual:docs-catalog";

import type { Platform } from "./platform-tabs";

export const SidebarActions = ({ platform }: { platform: Platform }) => {
  const isNative = platform === "native";

  return (
    <SidebarFooter className="flex-row items-center justify-between">
      <div className="flex items-center gap-related">
        <Button
          href="https://github.com/erbium-app/erbium-ui"
          size="icon"
          variant="ghost"
          aria-label="Erbium UI on GitHub"
        >
          <Icon name="github" />
        </Button>
        <Link
          to="/docs/$"
          params={{ _splat: isNative ? "native/changelog" : "changelog" }}
          className="inline-flex min-h-8 items-center rounded-md px-1 text-metadata text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          v{isNative ? releases.nativeVersion : releases.version}
          <span className="sr-only"> changelog</span>
        </Link>
      </div>
      <ThemeToggle />
    </SidebarFooter>
  );
};
