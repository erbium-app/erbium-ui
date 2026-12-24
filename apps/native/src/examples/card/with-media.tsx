import {
  Card,
  CardDescription,
  CardHeader,
  CardMedia,
  CardTitle,
} from "@erbium/ui-native/components/card";
import { Icon } from "@erbium/ui-native/components/icon";

const Example = () => (
  <Card>
    <CardMedia className="h-40 items-center justify-center bg-muted text-muted-foreground">
      <Icon className="size-8" name="map" />
    </CardMedia>
    <CardHeader>
      <CardTitle>Lisbon</CardTitle>
      <CardDescription>Four days in May.</CardDescription>
    </CardHeader>
  </Card>
);

export default Example;
