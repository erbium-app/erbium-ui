import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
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

const creditCard = "Credit card";

const invoices: Invoice[] = [
  { amount: 250, id: "INV001", method: creditCard, status: "Paid" },
  { amount: 150, id: "INV002", method: "PayPal", status: "Pending" },
  { amount: 350, id: "INV003", method: "Bank transfer", status: "Unpaid" },
  { amount: 450, id: "INV004", method: creditCard, status: "Paid" },
  { amount: 550, id: "INV005", method: "PayPal", status: "Paid" },
  { amount: 200, id: "INV006", method: "Bank transfer", status: "Pending" },
  { amount: 300, id: "INV007", method: creditCard, status: "Unpaid" },
];

const currency = new Intl.NumberFormat("en-US", {
  currency: "USD",
  style: "currency",
});

export default function TableExample() {
  return (
    <Table>
      <TableCaption>A list of your recent invoices.</TableCaption>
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
    </Table>
  );
}
