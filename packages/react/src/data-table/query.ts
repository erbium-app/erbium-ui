import { isFilterRule, isRuleEmpty } from "#filters/core";
import type { FilterState } from "#filters/core";

import type { DataTableQuery } from "./search";

/*
 * What a table shows can run ahead of the query its rows answer: a search being typed, a filter
 * chip still waiting for a value, or a change a server table holds back until the reader pauses.
 * These functions keep that draft apart from the query and decide what is left of it when the
 * query changes.
 */

/** What a set of filters says, whatever the order of the keys its rules were written with. */
const filtersKey = (filters: FilterState) =>
  JSON.stringify(
    filters.map(({ id, value }) =>
      isFilterRule(value)
        ? [id, value.type, value.operator, value.values]
        : [id, value]
    )
  );

const isSameFilters = (a: FilterState, b: FilterState) =>
  a === b || filtersKey(a) === filtersKey(b);

const queryKey = ({
  columnFilters,
  globalFilter,
  pagination,
  sorting,
}: DataTableQuery) =>
  JSON.stringify([
    globalFilter,
    filtersKey(columnFilters),
    sorting.map(({ id, desc }) => [id, desc]),
    pagination.pageIndex,
    pagination.pageSize,
  ]);

const isSameQuery = (a: DataTableQuery, b: DataTableQuery) =>
  a === b || queryKey(a) === queryKey(b);

/** The rules that constrain rows: every filter except rules still waiting for a value. */
const committedFilters = (filters: FilterState): FilterState =>
  filters.filter(({ value }) => !isFilterRule(value) || !isRuleEmpty(value));

/** The parts of a query that are drafted. */
type DraftedQuery = Pick<DataTableQuery, "columnFilters" | "globalFilter">;

interface Draft<TValue> {
  value: TValue;
  /** Values given to the query that it has not shown yet, oldest first. */
  sent: TValue[];
}

/** The parts of the query that run ahead of it. */
interface QueryDrafts {
  columnFilters?: Draft<FilterState>;
  globalFilter?: Draft<string>;
}

const withoutDrafts: QueryDrafts = {};

/** How one drafted part of a query reaches it, and when two values of it are the same. */
interface Part<TValue> {
  commit: (value: TValue) => TValue;
  isSame: (a: TValue, b: TValue) => boolean;
}

const filtersPart: Part<FilterState> = {
  commit: committedFilters,
  isSame: isSameFilters,
};

const searchPart: Part<string> = {
  commit: (value) => value,
  isSame: Object.is,
};

/**
 * What is left of a draft once the query shows `live` instead of `seen`. A draft survives its own
 * value arriving, however late, and changes to other parts of the query. It gives way to a value
 * from elsewhere, such as Back or a link.
 */
const rebase = <TValue>(
  draft: Draft<TValue> | undefined,
  live: TValue,
  seen: TValue,
  { commit, isSame }: Part<TValue>
): Draft<TValue> | undefined => {
  if (draft === undefined || isSame(live, seen)) {
    return draft;
  }

  if (isSame(commit(draft.value), live)) {
    // A rule without a value is on screen only, so the draft that holds it stays.
    return isSame(draft.value, live)
      ? undefined
      : { sent: [], value: draft.value };
  }

  const arrived = draft.sent.findIndex((value) => isSame(value, live));

  return arrived === -1
    ? undefined
    : { sent: draft.sent.slice(arrived + 1), value: draft.value };
};

/** The drafts that still stand after the query changed from `seen` to `live`. */
const rebaseDrafts = (
  drafts: QueryDrafts,
  live: DraftedQuery,
  seen: DraftedQuery
): QueryDrafts => ({
  columnFilters: rebase(
    drafts.columnFilters,
    live.columnFilters,
    seen.columnFilters,
    filtersPart
  ),
  globalFilter: rebase(
    drafts.globalFilter,
    live.globalFilter,
    seen.globalFilter,
    searchPart
  ),
});

const send = <TValue>(
  draft: Draft<TValue> | undefined,
  { commit }: Part<TValue>
): Draft<TValue> | undefined =>
  draft && { ...draft, sent: [...draft.sent, commit(draft.value)] };

/** The drafts once they are given to the query. */
const sendDrafts = (drafts: QueryDrafts): QueryDrafts => ({
  columnFilters: send(drafts.columnFilters, filtersPart),
  globalFilter: send(drafts.globalFilter, searchPart),
});

/** A query with the drafts it should answer. */
const applyDrafts = (
  query: DataTableQuery,
  drafts: QueryDrafts
): DataTableQuery => ({
  ...query,
  columnFilters:
    drafts.columnFilters === undefined
      ? query.columnFilters
      : committedFilters(drafts.columnFilters.value),
  globalFilter: drafts.globalFilter?.value ?? query.globalFilter,
});

/** A query back on its first page, unless `next` changes nothing. */
const changeQuery = (
  last: DataTableQuery,
  next: DataTableQuery
): DataTableQuery =>
  isSameQuery(last, next)
    ? last
    : { ...next, pagination: { ...next.pagination, pageIndex: 0 } };

/** Whether a query leaves rows out: it searches or filters. */
const isQueryFiltered = (query: DataTableQuery) =>
  query.globalFilter !== "" || committedFilters(query.columnFilters).length > 0;

export {
  applyDrafts,
  changeQuery,
  isQueryFiltered,
  isSameQuery,
  rebaseDrafts,
  sendDrafts,
  withoutDrafts,
};

export type { QueryDrafts };
