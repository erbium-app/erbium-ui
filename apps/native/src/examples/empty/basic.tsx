import { Button } from "@erbium/ui-native/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@erbium/ui-native/components/empty";
import { Icon } from "@erbium/ui-native/components/icon";

const Example = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Icon name="folder-01" />
      </EmptyMedia>
      <EmptyTitle>No projects yet</EmptyTitle>
      <EmptyDescription>Projects you create show up here.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button>New project</Button>
    </EmptyContent>
  </Empty>
);

export default Example;
