import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@erbium/ui/components/table";

interface Invoice {
  id: string;
  status: string;
  method: string;
  amount: number;
}

const invoices: Invoice[] = [
  { amount: 250, id: "INV001", method: "Credit card", status: "Paid" },
  { amount: 150, id: "INV002", method: "PayPal", status: "Pending" },
  { amount: 350, id: "INV003", method: "Bank transfer", status: "Unpaid" },
  { amount: 450, id: "INV004", method: "Credit card", status: "Paid" },
];

const currency = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

const total = invoices.reduce((sum, { amount }) => sum + amount, 0);

export default function TableFooterExample() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell className="font-medium">{invoice.id}</TableCell>
            <TableCell>{invoice.status}</TableCell>
            <TableCell>{invoice.method}</TableCell>
            <TableCell className="text-end tabular-nums">
              {currency.format(invoice.amount)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-end tabular-nums">
            {currency.format(total)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
