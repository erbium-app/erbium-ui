import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@erbium/ui-native/components/tooltip";

const Example = () => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          aria-label="Copy link"
          className="self-center"
          size="icon"
          variant="outline"
        >
          <Icon name="copy" />
        </Button>
      }
    />
    <TooltipContent>Copy link</TooltipContent>
  </Tooltip>
);

export default Example;
