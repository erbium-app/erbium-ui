import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui-native/components/item";

const Example = () => (
  <ItemGroup variant="panel">
    <Item>
      <ItemMedia>
        <Icon name="file-01" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Contract.pdf</ItemTitle>
        <ItemDescription>Edited yesterday</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button size="sm" variant="outline">
          Open
        </Button>
      </ItemActions>
    </Item>
    <ItemSeparator />
    <Item>
      <ItemMedia>
        <Icon name="file-01" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Invoice.pdf</ItemTitle>
        <ItemDescription>Edited in March</ItemDescription>
      </ItemContent>
    </Item>
  </ItemGroup>
);

export default Example;
