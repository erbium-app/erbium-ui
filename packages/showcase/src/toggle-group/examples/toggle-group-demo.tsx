import { Icon } from "@erbium/ui/components/icon";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui/components/toggle-group";

export default function ToggleGroupExample() {
  return (
    <ToggleGroup size="icon" variant="outline">
      <ToggleGroupItem value="bold" aria-label="Toggle bold">
        <Icon name="bold" />
      </ToggleGroupItem>
      <ToggleGroupItem value="italic" aria-label="Toggle italic">
        <Icon name="italic" />
      </ToggleGroupItem>
      <ToggleGroupItem value="strikethrough" aria-label="Toggle strikethrough">
        <Icon name="underline" />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
