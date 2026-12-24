import { Collapsible as CollapsiblePrimitive } from "@erbium-ui/react-native/collapsible";
import type {
  CollapsiblePanelProps,
  CollapsibleRootProps,
  CollapsibleTriggerProps as CollapsibleTriggerPrimitiveProps,
} from "@erbium-ui/react-native/collapsible";

import { Reveal } from "#components/reveal";
import { scoped } from "#components/text-scope";
import type { Styled } from "#lib/types";

type CollapsibleProps = Styled<CollapsibleRootProps>;

const Collapsible = (props: CollapsibleProps) => (
  <CollapsiblePrimitive.Root {...props} />
);

type CollapsibleTriggerProps = Styled<CollapsibleTriggerPrimitiveProps>;

/** Opens and closes the content. Give it a look with `render`, such as a `Button`. */
const CollapsibleTrigger = ({
  children,
  className = "",
  ...props
}: CollapsibleTriggerProps) =>
  props.render === undefined ? (
    <CollapsiblePrimitive.Trigger {...props} {...scoped(className, children)} />
  ) : (
    <CollapsiblePrimitive.Trigger {...props} className={className}>
      {children}
    </CollapsiblePrimitive.Trigger>
  );

type CollapsibleContentProps = Styled<CollapsiblePanelProps>;

const CollapsibleContent = ({
  children,
  className = "",
  ...props
}: CollapsibleContentProps) => (
  <CollapsiblePrimitive.Panel
    keepMounted
    render={(panel, { open }) => <Reveal {...panel} open={open} />}
    {...props}
    {...scoped(className, children)}
  />
);

export { Collapsible, CollapsibleContent, CollapsibleTrigger };

export type {
  CollapsibleContentProps,
  CollapsibleProps,
  CollapsibleTriggerProps,
};
