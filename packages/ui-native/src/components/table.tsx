import { Table as TablePrimitive } from "@erbium-ui/react-native/table";
import type {
  TableProps as TablePartProps,
  TableTextProps,
} from "@erbium-ui/react-native/table";
import type * as React from "react";
import { ScrollView } from "react-native";
import type { ScrollViewProps } from "react-native";

import { scoped } from "#components/text-scope";
import { mapChildren } from "#lib/children";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Separator } from "./separator";

type TableSectionProps = Styled<TablePartProps>;

interface TableProps extends TableSectionProps {
  /** Props of the frame that scrolls sideways. */
  containerProps?: ScrollViewProps | undefined;
}

/**
 * Rows and columns. It scrolls sideways when it is wider than the screen. React Native does not
 * line columns up by itself, so give the head and the cells of a column the same width: `w-32`, or
 * `flex-1` to share what is left.
 */
const Table = ({ className, containerProps, ...props }: TableProps) => (
  <ScrollView
    className="w-full grow-0"
    contentContainerClassName="min-w-full"
    horizontal
    showsHorizontalScrollIndicator={false}
    {...containerProps}
  >
    <TablePrimitive.Root {...props} className={cn("min-w-full", className)} />
  </ScrollView>
);

/** Draws a line between rows. */
const parted = (children: React.ReactNode) =>
  mapChildren(children, (row, index) => (
    <>
      {index === 0 ? null : <Separator />}
      {row}
    </>
  ));

const TableHeader = ({ children, ...props }: TableSectionProps) => (
  <TablePrimitive.Header {...props}>
    {parted(children)}
    <Separator />
  </TablePrimitive.Header>
);

const TableBody = ({ children, ...props }: TableSectionProps) => (
  <TablePrimitive.Body {...props}>{parted(children)}</TablePrimitive.Body>
);

const TableFooter = ({ children, className, ...props }: TableSectionProps) => (
  <TablePrimitive.Footer
    {...props}
    {...scoped(
      cn("font-sans-medium surface-footer-panel text-caption", className),
      parted(children)
    )}
  />
);

interface TableRowProps extends TableSectionProps {
  /** @default false */
  selected?: boolean | undefined;
}

const TableRow = ({ className, selected = false, ...props }: TableRowProps) => (
  <TablePrimitive.Row
    aria-selected={selected}
    {...props}
    className={cn("flex-row", selected && "bg-accent-selected", className)}
  />
);

const TableHead = ({ children, className, ...props }: TableSectionProps) => (
  <TablePrimitive.Head
    {...props}
    {...scoped(
      cn(
        "min-h-row flex-row items-center px-related text-control text-foreground",
        className
      ),
      children
    )}
  />
);

const TableCell = ({ children, className, ...props }: TableSectionProps) => (
  <TablePrimitive.Cell
    {...props}
    {...scoped(
      cn(
        "min-h-row flex-row items-center gap-related px-related py-tight text-caption",
        className
      ),
      children
    )}
  />
);

const TableCaption = ({ className, ...props }: Styled<TableTextProps>) => (
  <TablePrimitive.Caption
    {...props}
    className={cn("mt-4 text-caption text-muted-foreground", className)}
  />
);

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};

export type { TableProps, TableRowProps };
