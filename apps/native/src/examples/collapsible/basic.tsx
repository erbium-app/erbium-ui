import { Button } from "@erbium/ui-native/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@erbium/ui-native/components/collapsible";

const Example = () => (
  <Collapsible>
    <CollapsibleTrigger render={<Button variant="outline">Details</Button>} />
    <CollapsibleContent className="pt-2">
      Sent from Berlin on Monday.
    </CollapsibleContent>
  </Collapsible>
);

export default Example;
