import { Avatar, AvatarFallback } from "@erbium/ui-native/components/avatar";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@erbium/ui-native/components/item";

const people = [
  { initials: "AL", name: "Ada Lovelace", role: "Owner" },
  { initials: "GH", name: "Grace Hopper", role: "Editor" },
];

const Example = () => (
  <ItemGroup>
    {people.map(({ initials, name, role }) => (
      <Item key={name} size="sm" variant="card">
        <ItemMedia>
          <Avatar>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{name}</ItemTitle>
          <ItemDescription>{role}</ItemDescription>
        </ItemContent>
      </Item>
    ))}
  </ItemGroup>
);

export default Example;
