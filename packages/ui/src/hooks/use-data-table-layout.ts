import { useTimeout } from "@base-ui/utils/useTimeout";
import { Option, Schema } from "effect";
import * as React from "react";

import type { DataTableInstance } from "./use-data-table";

const ColumnIds = Schema.mutable(Schema.Array(Schema.String));

/** The parts of a table a reader arranges: which columns show, in what order, where and how wide. */
const Layout = Schema.Struct({
  columnOrder: ColumnIds,
  columnPinning: Schema.Struct({ end: ColumnIds, start: ColumnIds }),
  columnSizing: Schema.Record(Schema.String, Schema.Number),
  columnVisibility: Schema.Record(Schema.String, Schema.Boolean),
});

const SavedLayout = Schema.fromJsonString(Layout);
const readLayout = Schema.decodeUnknownOption(SavedLayout);

// Storage can be full or turned off; the table then works without remembering.
const readStorage = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the layout lasts until the page is left.
  }
};

const isKnown = (known: Set<string>) => (id: string) => known.has(id);

const pickKnown = <TValue>(
  values: Readonly<Record<string, TValue>>,
  known: Set<string>
) => Object.fromEntries(Object.entries(values).filter(([id]) => known.has(id)));

/** How long the layout rests before it is written, since resizing changes it on every frame. */
const saveDelay = 200;

/**
 * Remembers in this browser how a reader arranged a table's columns: hidden, moved, pinned and
 * resized. Call it beside `useDataTable`, with its table and a key of the table's own. The server
 * renders the default layout, and the saved one takes its place before the browser paints.
 */
const useDataTableLayout = <TData extends object>(
  table: DataTableInstance<TData>,
  storageKey: string
) => {
  const { columnOrder, columnPinning, columnSizing, columnVisibility } =
    table.state;

  const layout = JSON.stringify({
    columnOrder,
    columnPinning,
    columnSizing,
    columnVisibility,
  });

  const timer = useTimeout();

  // The layout the storage holds, or the default one while it holds none.
  const saved = React.useRef<string>(undefined);

  const restore = React.useEffectEvent((key: string) => {
    const stored = readStorage(key);
    saved.current = stored ?? layout;

    if (stored === null) {
      return;
    }

    // Columns that are gone since are left out.
    const known = new Set(table.getAllLeafColumns().map(({ id }) => id));

    Option.map(readLayout(stored), (last) => {
      table.setColumnOrder(last.columnOrder.filter(isKnown(known)));
      table.setColumnPinning({
        end: last.columnPinning.end.filter(isKnown(known)),
        start: last.columnPinning.start.filter(isKnown(known)),
      });
      table.setColumnSizing(pickKnown(last.columnSizing, known));
      table.setColumnVisibility(pickKnown(last.columnVisibility, known));
    });
  });

  React.useLayoutEffect(() => {
    restore(storageKey);
  }, [storageKey]);

  React.useEffect(() => {
    if (layout !== saved.current) {
      timer.start(saveDelay, () => {
        saved.current = layout;
        writeStorage(storageKey, layout);
      });
    }

    return timer.clear;
  }, [layout, storageKey, timer]);
};

export { useDataTableLayout };
