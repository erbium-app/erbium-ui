import { Button } from "@erbium/ui-native/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@erbium/ui-native/components/collapsible";

const Example = () => (
  <Collapsible className="items-center" defaultOpen>
    <CollapsibleTrigger render={<Button variant="ghost">Order 24</Button>} />
    <CollapsibleContent className="pt-2">
      Arrives on Thursday.
    </CollapsibleContent>
  </Collapsible>
);

export default Example;
