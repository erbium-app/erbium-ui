import { InvoicesTable } from "#data-table/helpers.tsx";

export default function DataTableEmptyExample() {
  return (
    <div className="w-full min-w-72 p-4">
      <InvoicesTable empty />
    </div>
  );
}
