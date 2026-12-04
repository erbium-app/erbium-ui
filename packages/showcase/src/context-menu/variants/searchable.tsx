import { CopyButton } from "@erbium/ui/blocks/copy-button";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "@erbium/ui/components/context-menu";
import {
  MenuEmpty,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSearch,
} from "@erbium/ui/components/menu";
import { useState } from "react";

export default function SearchableExample() {
  const [action, setAction] = useState("No action selected.");

  return (
    <div className="grid gap-related">
      <ContextMenu searchable>
        <ContextMenuTrigger className="flex min-h-32 items-center justify-center rounded-lg border border-dashed p-panel text-control">
          Right-click for project actions
        </ContextMenuTrigger>
        <ContextMenuContent className="w-72">
          <MenuSearch aria-label="Search project actions" />
          <MenuEmpty>No project actions found.</MenuEmpty>
          <MenuList>
            <MenuGroup>
              <MenuLabel>Project</MenuLabel>
              {["Open project", "Rename project", "Duplicate project"].map(
                (label) => (
                  <MenuItem
                    key={label}
                    label={label}
                    onClick={() => {
                      setAction(label);
                    }}
                  >
                    {label}
                  </MenuItem>
                )
              )}
              <CopyButton
                value="https://erbium.app/projects/erbium"
                render={<MenuItem label="Copy project link" />}
                onClick={() => {
                  setAction("Copy project link");
                }}
              >
                Copy project link
              </CopyButton>
            </MenuGroup>

            <MenuGroup>
              <MenuLabel>Export</MenuLabel>
              {[
                "Export PDF",
                "Export Markdown",
                "Export CSV",
                "Download archive",
              ].map((label) => (
                <MenuItem
                  key={label}
                  label={label}
                  onClick={() => {
                    setAction(label);
                  }}
                >
                  {label}
                </MenuItem>
              ))}
            </MenuGroup>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
      <output className="text-caption text-muted-foreground">{action}</output>
    </div>
  );
}
