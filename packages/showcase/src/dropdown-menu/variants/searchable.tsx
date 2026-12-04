import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "@erbium/ui/components/dropdown-menu";
import {
  MenuCheckboxItem,
  MenuEmpty,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSearch,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";
import { useState } from "react";

export default function SearchableExample() {
  const [action, setAction] = useState("No action selected.");

  return (
    <div className="grid gap-related">
      <DropdownMenu searchable>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Project actions
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-72">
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
            <MenuSub searchable>
              <MenuSubTrigger label="Move to folder">
                Move to folder
              </MenuSubTrigger>
              <MenuSubContent className="w-64">
                <MenuSearch
                  aria-label="Search folders"
                  placeholder="Search folders…"
                />
                <MenuEmpty>No folders found.</MenuEmpty>
                <MenuList>
                  {["Design", "Engineering", "Research"].map((folder) => (
                    <MenuItem
                      key={folder}
                      label={folder}
                      onClick={() => {
                        setAction(`Move to ${folder}`);
                      }}
                    >
                      {folder}
                    </MenuItem>
                  ))}
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuCheckboxItem label="Keep available offline" defaultChecked>
              Keep available offline
            </MenuCheckboxItem>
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
        </DropdownMenuContent>
      </DropdownMenu>
      <output className="text-caption text-muted-foreground">{action}</output>
    </div>
  );
}
