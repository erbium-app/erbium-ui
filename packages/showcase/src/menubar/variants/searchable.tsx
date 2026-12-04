import { CopyButton } from "@erbium/ui/blocks/copy-button";
import {
  MenuEmpty,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSearch,
} from "@erbium/ui/components/menu";
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
} from "@erbium/ui/components/menubar";
import { useState } from "react";

export default function SearchableExample() {
  const [action, setAction] = useState("No action selected.");

  return (
    <div className="grid gap-related">
      <Menubar>
        <MenubarMenu searchable>
          <MenubarTrigger>Project</MenubarTrigger>
          <MenubarContent className="w-72">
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
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <output className="text-caption text-muted-foreground">{action}</output>
    </div>
  );
}
