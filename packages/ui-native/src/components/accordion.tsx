import { Accordion as AccordionPrimitive } from "@erbium-ui/react-native/accordion";
import type {
  AccordionItemProps as AccordionItemPrimitiveProps,
  AccordionPanelProps,
  AccordionRootProps,
  AccordionTriggerProps as AccordionTriggerPrimitiveProps,
} from "@erbium-ui/react-native/accordion";
import * as React from "react";
import { Pressable } from "react-native";

import { Reveal } from "#components/reveal";
import { RotatingChevron } from "#components/rotating-chevron";
import { scoped } from "#components/text-scope";
import { mapChildren } from "#lib/children";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Separator } from "./separator";

type AccordionProps = Styled<AccordionRootProps>;

const LastItemContext = React.createContext(false);

/** Headings that each open a panel. */
const Accordion = ({ children, className, ...props }: AccordionProps) => (
  <AccordionPrimitive.Root {...props} className={cn("w-full", className)}>
    {mapChildren(children, (item, index, count) => (
      <LastItemContext.Provider value={index === count - 1}>
        {item}
      </LastItemContext.Provider>
    ))}
  </AccordionPrimitive.Root>
);

type AccordionItemProps = Styled<AccordionItemPrimitiveProps>;

const AccordionItem = ({ children, ...props }: AccordionItemProps) => (
  <AccordionPrimitive.Item {...props}>
    {children}
    {React.useContext(LastItemContext) ? null : <Separator />}
  </AccordionPrimitive.Item>
);

type AccordionTriggerProps = Styled<AccordionTriggerPrimitiveProps>;

const AccordionTrigger = ({
  children,
  className,
  ...props
}: AccordionTriggerProps) => (
  <AccordionPrimitive.Header>
    <AccordionPrimitive.Trigger
      render={(trigger, { open }) => (
        <Pressable
          {...trigger}
          {...scoped(
            cn(
              "min-h-11 flex-row items-center justify-between gap-related rounded-lg py-related text-control text-foreground active:opacity-60 data-disabled:opacity-50",
              className
            ),
            <>
              {children}
              <RotatingChevron
                className="size-4 text-muted-foreground"
                open={open}
              />
            </>
          )}
        />
      )}
      {...props}
    />
  </AccordionPrimitive.Header>
);

type AccordionContentProps = Styled<AccordionPanelProps>;

const AccordionContent = ({
  children,
  className,
  ...props
}: AccordionContentProps) => (
  <AccordionPrimitive.Panel
    keepMounted
    render={(panel, { open }) => <Reveal {...panel} open={open} />}
    {...props}
    {...scoped(cn("text-caption", className), children)}
  />
);

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };

export type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
};
