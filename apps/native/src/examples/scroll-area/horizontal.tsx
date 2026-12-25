import { Badge } from "@erbium/ui-native/components/badge";
import { ScrollArea } from "@erbium/ui-native/components/scroll-area";

const topics = [
  "Design",
  "Engineering",
  "Marketing",
  "Research",
  "Sales",
  "Support",
  "Writing",
];

const Example = () => (
  <ScrollArea
    contentClassName="gap-related"
    orientation="horizontal"
    showsHorizontalScrollIndicator={false}
  >
    {topics.map((topic) => (
      <Badge key={topic}>{topic}</Badge>
    ))}
  </ScrollArea>
);

export default Example;
