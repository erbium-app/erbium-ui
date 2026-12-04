import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import { Icon } from "@erbium/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui/components/input-group";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

export default function InputGroupDropdownExample() {
  return (
    <div className="grid w-full max-w-sm gap-group">
      <InputGroup>
        <InputGroupInput placeholder="Enter file name" />
        <InputGroupAddon align="inline-end">
          <Menu>
            <MenuTrigger
              render={
                <InputGroupButton
                  variant="ghost"
                  aria-label="More"
                  size="icon-xs"
                >
                  <Icon name="more-horizontal" />
                </InputGroupButton>
              }
            />
            <MenuContent align="end">
              <MenuList>
                <MenuItem>Settings</MenuItem>
                <CopyButton
                  value="/projects/erbium/script.js"
                  render={<MenuItem />}
                >
                  <CopyButtonIcon />
                  <span>Copy path</span>
                </CopyButton>
                <MenuItem>Open location</MenuItem>
              </MenuList>
            </MenuContent>
          </Menu>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup className="[--radius:1rem]">
        <InputGroupInput placeholder="Enter search query" />
        <InputGroupAddon align="inline-end">
          <Menu>
            <MenuTrigger
              render={
                <InputGroupButton variant="ghost" className="text-metadata">
                  Search In... <RotatingChevron className="size-3" />
                </InputGroupButton>
              }
            />
            <MenuContent align="end" className="[--radius:0.95rem]">
              <MenuList>
                <MenuItem>Documentation</MenuItem>
                <MenuItem>Blog Posts</MenuItem>
                <MenuItem>Changelog</MenuItem>
              </MenuList>
            </MenuContent>
          </Menu>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}
