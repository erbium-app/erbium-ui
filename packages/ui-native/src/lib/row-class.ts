/* Rows of menus and selects. A phone has no hover, so a row lights up while it is pressed. */

const rowClassName =
  "row-size flex-row items-center gap-related rounded-md px-2 text-control-sm active:bg-accent data-disabled:opacity-50";

const selectedRowClassName = "bg-accent-pressed text-accent-foreground";

export { rowClassName, selectedRowClassName };
