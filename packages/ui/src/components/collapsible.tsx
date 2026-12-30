import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";

import { disclosurePanel } from "#classes/disclosure-panel";
import { cn } from "#lib/utils";

const Collapsible = ({ ...props }: CollapsiblePrimitive.Root.Props) => (
  <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />
);

const CollapsibleTrigger = ({
  className,
  ...props
}: CollapsiblePrimitive.Trigger.Props) => (
  <CollapsiblePrimitive.Trigger
    data-slot="collapsible-trigger"
    className={cn("group/disclosure select-none", className)}
    {...props}
  />
);

const CollapsibleContent = ({
  className,
  ...props
}: CollapsiblePrimitive.Panel.Props) => (
  <CollapsiblePrimitive.Panel
    data-slot="collapsible-content"
    className={cn(disclosurePanel, "h-(--collapsible-panel-height)", className)}
    {...props}
  />
);

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
