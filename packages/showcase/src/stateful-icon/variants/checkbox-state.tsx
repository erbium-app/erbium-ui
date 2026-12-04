import { Button } from "@erbium/ui/components/button";
import { Checkbox } from "@erbium/ui/components/checkbox";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "@erbium/ui/components/context-menu";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "@erbium/ui/components/dropdown-menu";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { MenuCheckboxItem, MenuList } from "@erbium/ui/components/menu";
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
} from "@erbium/ui/components/menubar";
import { useState } from "react";

export default function CheckboxStateExample() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="grid gap-group">
      <Field orientation="horizontal">
        <Checkbox checked={checked} onCheckedChange={setChecked} />
        <FieldLabel>Show details</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Checkbox indeterminate />
        <FieldLabel>Mixed selection</FieldLabel>
      </Field>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          View options
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <MenuList>
            <MenuCheckboxItem checked={checked} onCheckedChange={setChecked}>
              Show details
            </MenuCheckboxItem>
          </MenuList>
        </DropdownMenuContent>
      </DropdownMenu>
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenuList>
              <MenuCheckboxItem checked={checked} onCheckedChange={setChecked}>
                Show details
              </MenuCheckboxItem>
            </MenuList>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <ContextMenu>
        <ContextMenuTrigger className="rounded-lg border border-dashed p-panel text-control">
          Right-click for view options
        </ContextMenuTrigger>
        <ContextMenuContent>
          <MenuList>
            <MenuCheckboxItem checked={checked} onCheckedChange={setChecked}>
              Show details
            </MenuCheckboxItem>
          </MenuList>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
