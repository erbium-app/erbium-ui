import { Button } from "@erbium/ui-native/components/button";
import { Input } from "@erbium/ui-native/components/input";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@erbium/ui-native/components/popover";

const Example = () => (
  <Popover>
    <PopoverTrigger
      render={
        <Button className="self-center" variant="outline">
          Share
        </Button>
      }
    />
    <PopoverContent>
      <PopoverHeader>
        <PopoverTitle>Share this file</PopoverTitle>
        <PopoverDescription>
          Anyone with the link can read it.
        </PopoverDescription>
      </PopoverHeader>
      <Input aria-label="Link" defaultValue="erbium.app/f/24" />
    </PopoverContent>
  </Popover>
);

export default Example;
