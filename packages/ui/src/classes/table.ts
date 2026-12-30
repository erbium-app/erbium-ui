export const tableStyles = {
  table: "w-full border-separate border-spacing-0 caption-bottom text-caption",
  tableBody:
    "[&_tr:last-child]:bg-none [&>tr[data-state=selected]>*]:carve-bottom [&>tr[data-state=selected]>*]:bg-accent-selected [&>tr:last-child[data-state=selected]>*]:bg-none [&>tr[data-state=selected]>*:first-child]:rounded-s-lg [&>tr[data-state=selected]>*:last-child]:rounded-e-lg [&>tr[data-state=selected]:has(+tr[data-state=selected])>*]:rounded-b-none [&>tr[data-state=selected]+tr[data-state=selected]>*]:rounded-t-none",
  tableCaption: "mt-4 text-caption text-muted-foreground",
  tableCell:
    "px-3 py-2.5 align-middle whitespace-nowrap has-[[role=checkbox]]:pe-0",
  tableFooter: "surface-footer font-medium [&>tr]:last:bg-none",
  tableHead:
    "px-3 py-2.5 text-start align-middle font-medium whitespace-nowrap text-muted-foreground has-[[role=checkbox]]:pe-0",
  tableHeader: "[&_tr]:carve-bottom",
  tableRow:
    "carve-bottom transition-colors hover:bg-accent has-aria-expanded:bg-accent-pressed",
} as const;
