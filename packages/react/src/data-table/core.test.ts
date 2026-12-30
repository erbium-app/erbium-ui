import { describe, expect, it } from "vite-plus/test";

import { createRule, filterColumn } from "#filters/core";
import type { FilterState } from "#filters/core";

import {
  getDataTableStatus,
  getServerPageCount,
  isQueryFiltered,
  parseDataTableSearch,
  toDataTableSearch,
  validateDataTableSearch,
} from "./core";
import { rebaseDrafts, sendDrafts } from "./query";

const config = {
  columns: [
    { accessorKey: "id" },
    { accessorKey: "customer.name" },
    {
      accessorKey: "status",
      enableSorting: false,
      ...filterColumn({ label: "Status", type: "option" }),
    },
    { id: "actions" },
  ],
  defaultPageSize: 6,
  defaultSorting: [{ desc: true, id: "id" }],
};

const status = (...values: string[]): FilterState => [
  { id: "status", value: createRule("option", values) },
];

const query = (globalFilter: string, columnFilters: FilterState = []) => ({
  columnFilters,
  globalFilter,
});

describe(parseDataTableSearch, () => {
  it("reads every part of the query", () => {
    expect(
      parseDataTableSearch(
        {
          page: 2,
          q: 42,
          size: 20,
          sort: "customer_name,id.desc",
          status: "a",
        },
        config
      )
    ).toStrictEqual({
      columnFilters: status("a"),
      globalFilter: "42",
      pagination: { pageIndex: 1, pageSize: 20 },
      sorting: [
        { desc: false, id: "customer_name" },
        { desc: true, id: "id" },
      ],
    });
  });

  it("falls back to the defaults for values that do not fit", () => {
    expect(
      parseDataTableSearch(
        { page: "-1", size: 7, sort: "status,actions,nope" },
        config
      )
    ).toStrictEqual({
      columnFilters: [],
      globalFilter: "",
      pagination: { pageIndex: 0, pageSize: 6 },
      sorting: config.defaultSorting,
    });
  });

  it("keeps two tables on one route apart", () => {
    const users = { ...config, prefix: "users" };

    expect(
      parseDataTableSearch({ q: "other", "users.q": "ada" }, users).globalFilter
    ).toBe("ada");
    expect(
      validateDataTableSearch(users)({ q: "other", "users.page": 1 })
    ).toStrictEqual({ q: "other" });
  });
});

describe(toDataTableSearch, () => {
  it("round-trips a query and leaves defaults out", () => {
    const params = { page: 3, q: "ada", size: 20, sort: "id", status: "a,b" };

    expect(validateDataTableSearch(config)(params)).toStrictEqual(params);
    expect(
      validateDataTableSearch(config)({ page: 1, size: 6, sort: "id.desc" })
    ).toStrictEqual({});
  });
});

describe(getDataTableStatus, () => {
  const request = {
    hasData: true,
    hasError: false,
    isFetching: false,
    isOutdated: false,
  };

  it.each([
    ["loading", { hasData: false, isFetching: true }],
    ["error", { hasData: false, hasError: true }],
    ["loading", { hasData: false, hasError: true, isFetching: true }],
    ["idle", {}],
    ["idle", { isFetching: true }],
    ["updating", { isFetching: true, isOutdated: true }],
    ["error", { hasError: true }],
  ] as const)("is %s for %o", (expected, change) => {
    expect(getDataTableStatus({ ...request, ...change })).toBe(expected);
  });
});

describe(getServerPageCount, () => {
  const page = { pageIndex: 2, pageSize: 10 };

  it("counts pages from the total, or up to a page that is not full", () => {
    expect(getServerPageCount({ ...page, pageRows: 1, rowCount: 21 })).toBe(3);
    expect(getServerPageCount({ ...page, pageRows: 10 })).toBe(-1);
    expect(getServerPageCount({ ...page, pageRows: 4 })).toBe(3);
    expect(getServerPageCount(page)).toBe(-1);
  });
});

describe(isQueryFiltered, () => {
  it("ignores a rule without a value", () => {
    const blank = parseDataTableSearch({}, config);

    expect(isQueryFiltered({ ...blank, columnFilters: status() })).toBe(false);
    expect(isQueryFiltered({ ...blank, columnFilters: status("a") })).toBe(
      true
    );
  });
});

describe(rebaseDrafts, () => {
  it("keeps what was typed while an earlier value was on its way", () => {
    const sent = sendDrafts({ globalFilter: { sent: [], value: "a" } });

    const typed = {
      globalFilter: { sent: sent.globalFilter?.sent ?? [], value: "ab" },
    };

    expect(rebaseDrafts(typed, query("a"), query("")).globalFilter?.value).toBe(
      "ab"
    );
  });

  it("gives way to a value from elsewhere", () => {
    const drafts = { globalFilter: { sent: [], value: "ab" } };

    expect(
      rebaseDrafts(drafts, query("link"), query("")).globalFilter
    ).toBeUndefined();
  });

  it("keeps a chip without a value once the rest of its filters arrive", () => {
    const value = [
      ...status("a"),
      { id: "total", value: createRule("number") },
    ];

    expect(
      rebaseDrafts(
        { columnFilters: { sent: [], value } },
        query("", status("a")),
        query("")
      ).columnFilters?.value
    ).toStrictEqual(value);
  });
});
