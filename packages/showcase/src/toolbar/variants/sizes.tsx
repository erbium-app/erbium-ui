import { Icon } from "@erbium/ui/components/icon";
import { Toggle } from "@erbium/ui/components/toggle";
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "@erbium/ui/components/toolbar";

const sizes = [
  { label: "Small", size: "sm" },
  { label: "Default", size: "default" },
  { label: "Large", size: "lg" },
] as const;

export default function ToolbarSizesExample() {
  return (
    <div className="flex flex-col items-start gap-section">
      {sizes.map(({ label, size }) => (
        <Toolbar key={size} aria-label={`${label} toolbar`} size={size}>
          <ToolbarGroup aria-label={`${label} text style`}>
            <ToolbarButton render={<Toggle aria-label={`Bold, ${label}`} />}>
              Bold
            </ToolbarButton>
            <ToolbarButton render={<Toggle aria-label={`Italic, ${label}`} />}>
              Italic
            </ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarButton aria-label={`Insert link, ${label}`}>
            <Icon name="link-01" />
          </ToolbarButton>
        </Toolbar>
      ))}
    </div>
  );
}
