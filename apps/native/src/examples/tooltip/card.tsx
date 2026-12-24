import { Button } from "@erbium/ui-native/components/button";
import { Text } from "@erbium/ui-native/components/text";
import {
  Tooltip,
  TooltipCard,
  TooltipTrigger,
} from "@erbium/ui-native/components/tooltip";

const Example = () => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button className="self-center" variant="outline">
          Hold for details
        </Button>
      }
    />
    <TooltipCard>
      <Text className="text-control">Shared folder</Text>
      <Text className="text-muted-foreground">
        Everyone in the team can edit it.
      </Text>
    </TooltipCard>
  </Tooltip>
);

export default Example;
