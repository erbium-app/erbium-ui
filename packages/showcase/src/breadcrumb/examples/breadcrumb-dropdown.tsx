import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@erbium/ui/components/breadcrumb";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

export default function BreadcrumbDropdownExample() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator>
          <Icon name="dot" />
        </BreadcrumbSeparator>
        <BreadcrumbItem>
          <Menu>
            <MenuTrigger className="flex items-center gap-tight">
              Components
              <RotatingChevron className="size-3.5" />
            </MenuTrigger>
            <MenuContent align="start">
              <MenuList>
                <MenuGroup>
                  <MenuItem>Documentation</MenuItem>
                  <MenuItem>Themes</MenuItem>
                  <MenuItem>GitHub</MenuItem>
                </MenuGroup>
              </MenuList>
            </MenuContent>
          </Menu>
        </BreadcrumbItem>
        <BreadcrumbSeparator>
          <Icon name="dot" />
        </BreadcrumbSeparator>
        <BreadcrumbItem>
          <BreadcrumbPage>Breadcrumb</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
