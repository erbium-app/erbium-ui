import { Badge } from "#components/badge";
import { Button } from "#components/button";
import { Icon } from "#components/icon";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuTrigger,
} from "#components/menu";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "#components/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/select";
import { useDataTableContext } from "#hooks/use-data-table";
import { popItems } from "#lib/animate-items";
import { cn } from "#lib/utils";

import { columnLabel, useDataTableSettings } from "./data-table-rows";
import type { DataTableColumn } from "./data-table-rows";

/*
 * Sorts a data table by one column or several, from a button. It is how a list is sorted, since it
 * has no headers to click, and how a table is sorted by more than one column.
 */

interface SortRule {
  id: string;
  desc: boolean;
}

/** Puts other rules in the place of one, so its priority stays; none removes it. */
const replaceRule = (id: string, next: SortRule[]) => (last: SortRule[]) =>
  last.flatMap((rule) => (rule.id === id ? next : [rule]));

const SortRow = ({
  rule,
  columns,
  onChange: change,
  onRemove: remove,
}: {
  rule: SortRule;
  /** The columns this rule can sort by: its own, and those no other rule uses. */
  columns: DataTableColumn[];
  onChange: (rule: SortRule) => void;
  onRemove: () => void;
}) => {
  const { container } = useDataTableSettings();
  const own = columns.find(({ id }) => id === rule.id);
  const label = own === undefined ? rule.id : columnLabel(own);

  return (
    <li className="flex items-center gap-tight">
      <Select
        value={rule.id}
        items={columns.map((column) => ({
          label: columnLabel(column),
          value: column.id,
        }))}
        onValueChange={(id) => {
          if (id !== null) {
            change({ ...rule, id });
          }
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Sort by"
          className="min-w-0 flex-1"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent container={container}>
          {columns.map((column) => (
            <SelectItem key={column.id} value={column.id}>
              {columnLabel(column)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="sm"
        aria-label={`${label}: ${rule.desc ? "descending" : "ascending"}. Reverse the order`}
        onClick={() => {
          change({ ...rule, desc: !rule.desc });
        }}
      >
        <Icon
          name={rule.desc ? "chevron-down" : "chevron-up"}
          aria-hidden="true"
          data-icon="inline-start"
        />
        {rule.desc ? "Desc" : "Asc"}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Stop sorting by ${label}`}
        onClick={remove}
      >
        <Icon name="x" aria-hidden="true" />
      </Button>
    </li>
  );
};

/** Sorts by one or more columns, the first deciding. Lists every column that can be sorted. */
const DataTableSort = ({ className }: { className?: string }) => {
  const table = useDataTableContext();
  const { container } = useDataTableSettings();
  const { sorting } = table.state;
  const used = new Set(sorting.map(({ id }) => id));

  const columns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort());

  const unused = columns.filter(({ id }) => !used.has(id));

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="sm" className={className} />}
      >
        <Icon
          name="arrow-up-down"
          aria-hidden="true"
          data-icon="inline-start"
        />
        Sort
        {sorting.length > 1 ? (
          <Badge variant="secondary">{sorting.length}</Badge>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="start" container={container} className="w-80">
        <PopoverTitle>Sort by</PopoverTitle>
        <ul
          ref={popItems}
          className={cn(
            "flex flex-col gap-tight",
            sorting.length === 0 && "hidden"
          )}
        >
          {sorting.map((rule) => (
            <SortRow
              key={rule.id}
              rule={rule}
              columns={columns.filter(
                ({ id }) => id === rule.id || !used.has(id)
              )}
              onChange={(next) => {
                table.setSorting(replaceRule(rule.id, [next]));
              }}
              onRemove={() => {
                table.setSorting(replaceRule(rule.id, []));
              }}
            />
          ))}
        </ul>
        <Menu>
          <MenuTrigger
            disabled={unused.length === 0}
            render={<Button variant="ghost" size="sm" className="self-start" />}
          >
            <Icon name="plus" aria-hidden="true" data-icon="inline-start" />
            Add a column
          </MenuTrigger>
          <MenuContent align="start" container={container}>
            <MenuList>
              {unused.map((column) => (
                <MenuItem
                  key={column.id}
                  onClick={() => {
                    table.setSorting((last) => [
                      ...last,
                      { desc: false, id: column.id },
                    ]);
                  }}
                >
                  {columnLabel(column)}
                </MenuItem>
              ))}
            </MenuList>
          </MenuContent>
        </Menu>
      </PopoverContent>
    </Popover>
  );
};

export { DataTableSort };
