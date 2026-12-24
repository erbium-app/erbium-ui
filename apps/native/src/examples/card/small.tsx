import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@erbium/ui-native/components/card";

const Example = () => (
  <Card size="sm">
    <CardHeader>
      <CardTitle>Storage</CardTitle>
      <CardDescription>36 GB of 50 GB used.</CardDescription>
    </CardHeader>
    <CardContent>Photos take the most room.</CardContent>
  </Card>
);

export default Example;
