import { InvoicesTable } from "#data-table/helpers";
import type { InvoicesTableProps } from "#data-table/helpers";
import { defaultLatency } from "#loading";

export const defaultProps = {
  empty: false,
  fail: false,
  latency: defaultLatency,
  pageSize: 6,
} satisfies InvoicesTableProps;

export default function DataTablePlaygroundExample(
  args: InvoicesTableProps = defaultProps
) {
  return (
    <div className="w-full min-w-72 p-4">
      <InvoicesTable {...args} />
    </div>
  );
}
