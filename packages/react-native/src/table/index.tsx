import { Part } from "#internal/part";
import type { TextPartProps, ViewPartProps } from "#internal/part";

type TableProps = ViewPartProps;

type TableTextProps = TextPartProps;

const createSection =
  (role: "table" | "rowgroup" | "row" | "cell" | "columnheader") =>
  // oxlint-disable-next-line react/display-name -- `Table` names each part.
  (props: TableProps) => (
    <Part as="view" own={{ role }} props={props} state={{}} />
  );

const Caption = (props: TableTextProps) => (
  <Part as="text" props={props} state={{}} />
);

/** Rows and columns of static data. React Native has no table layout: give columns a width or flex. */
const Table = {
  Body: createSection("rowgroup"),
  Cell: createSection("cell"),
  Footer: createSection("rowgroup"),
  Head: createSection("columnheader"),
  Header: createSection("rowgroup"),
  Root: createSection("table"),
  Row: createSection("row"),
  Caption,
};

export { Table };

export type { TableProps, TableTextProps };
