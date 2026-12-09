import { Icon } from "@erbium/ui/components/icon";
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "@erbium/ui/components/toolbar";

export default function ToolbarVerticalExample() {
  return (
    <Toolbar aria-label="Text formatting" orientation="vertical">
      <ToolbarGroup aria-label="Text style">
        <ToolbarButton aria-label="Bold" size="icon">
          <Icon name="bold" />
        </ToolbarButton>
        <ToolbarButton aria-label="Italic" size="icon">
          <Icon name="italic" />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarSeparator />
      <ToolbarButton aria-label="Insert link" size="icon">
        <Icon name="link-01" />
      </ToolbarButton>
    </Toolbar>
  );
}
