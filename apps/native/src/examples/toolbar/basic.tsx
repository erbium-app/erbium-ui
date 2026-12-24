import { Icon } from "@erbium/ui-native/components/icon";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@erbium/ui-native/components/toolbar";

const Example = () => (
  <Toolbar aria-label="Message" className="self-center" size="icon">
    <ToolbarButton aria-label="Copy">
      <Icon name="copy" />
    </ToolbarButton>
    <ToolbarButton aria-label="Edit">
      <Icon name="pencil" />
    </ToolbarButton>
    <ToolbarSeparator />
    <ToolbarButton aria-label="Delete">
      <Icon name="trash" />
    </ToolbarButton>
  </Toolbar>
);

export default Example;
