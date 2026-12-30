import * as React from "react";

import { tableStyles } from "#classes/table";
import { cn } from "#lib/utils";

import { ScrollArea } from "./scroll-area";

/**
 * A table that scrolls sideways inside the shared scroll area. Give `viewportClassName` a height,
 * such as `max-h-96`, to scroll its rows too. `containerProps.className` styles
 * the outer frame (margins, sizing); the other `containerProps` land on the scrolling viewport,
 * which is the element to label and make focusable.
 */
const Table = ({
  className,
  containerProps,
  viewportClassName,
  ...props
}: React.ComponentProps<"table"> & {
  viewportClassName?: string;
  containerProps?: React.ComponentProps<"div">;
}) => {
  const { className: containerClassName, ...viewportProps } =
    containerProps ?? {};

  return (
    <ScrollArea
      data-slot="table-container"
      className={cn("w-full", containerClassName)}
      orientation={viewportClassName === undefined ? "horizontal" : "both"}
      viewportClassName={viewportClassName}
      fade="horizontal"
      viewportRender={<div data-slot="table-viewport" {...viewportProps} />}
    >
      <table
        data-slot="table"
        className={cn(tableStyles.table, className)}
        {...props}
      />
    </ScrollArea>
  );
};

const TableHeader = ({
  className,
  ...props
}: React.ComponentProps<"thead">) => (
  <thead
    data-slot="table-header"
    className={cn(tableStyles.tableHeader, className)}
    {...props}
  />
);

const TableBody = ({ className, ...props }: React.ComponentProps<"tbody">) => (
  <tbody
    data-slot="table-body"
    className={cn(tableStyles.tableBody, className)}
    {...props}
  />
);

const TableFooter = ({
  className,
  ...props
}: React.ComponentProps<"tfoot">) => (
  <tfoot
    data-slot="table-footer"
    className={cn(tableStyles.tableFooter, className)}
    {...props}
  />
);

const TableRow = ({ className, ...props }: React.ComponentProps<"tr">) => (
  <tr
    data-slot="table-row"
    className={cn(tableStyles.tableRow, className)}
    {...props}
  />
);

const TableHead = ({ className, ...props }: React.ComponentProps<"th">) => (
  <th
    data-slot="table-head"
    className={cn(tableStyles.tableHead, className)}
    {...props}
  />
);

const TableCell = ({ className, ...props }: React.ComponentProps<"td">) => (
  <td
    data-slot="table-cell"
    className={cn(tableStyles.tableCell, className)}
    {...props}
  />
);

const TableCaption = ({
  className,
  ...props
}: React.ComponentProps<"caption">) => (
  <caption
    data-slot="table-caption"
    className={cn(tableStyles.tableCaption, className)}
    {...props}
  />
);

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
