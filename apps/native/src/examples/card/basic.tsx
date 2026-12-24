import { Badge } from "@erbium/ui-native/components/badge";
import { Button } from "@erbium/ui-native/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@erbium/ui-native/components/card";

const Example = () => (
  <Card>
    <CardHeader>
      <CardTitle>Team plan</CardTitle>
      <CardDescription>Five seats, billed monthly.</CardDescription>
      <CardAction>
        <Badge variant="success">Active</Badge>
      </CardAction>
    </CardHeader>
    <CardContent>Renews on 1 May for $60.</CardContent>
    <CardFooter>
      <Button size="sm" variant="outline">
        Change plan
      </Button>
    </CardFooter>
  </Card>
);

export default Example;
