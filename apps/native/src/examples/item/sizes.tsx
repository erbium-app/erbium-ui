import { Icon } from "@erbium/ui-native/components/icon";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@erbium/ui-native/components/item";

const sizes = ["default", "sm", "xs"] as const;

const Example = () => (
  <ItemGroup>
    {sizes.map((size) => (
      <Item key={size} size={size} variant="card">
        <ItemMedia>
          <Icon name="folder-01" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Projects</ItemTitle>
          <ItemDescription>12 files</ItemDescription>
        </ItemContent>
      </Item>
    ))}
  </ItemGroup>
);

export default Example;
