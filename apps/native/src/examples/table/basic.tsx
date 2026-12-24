import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@erbium/ui-native/components/table";

const invoices = [
  { amount: "$250", id: "INV001", status: "Paid" },
  { amount: "$150", id: "INV002", status: "Due" },
];

const Example = () => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead className="flex-1">Invoice</TableHead>
        <TableHead className="w-28">Status</TableHead>
        <TableHead className="w-24 justify-end">Amount</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {invoices.map(({ amount, id, status }) => (
        <TableRow key={id}>
          <TableCell className="flex-1">{id}</TableCell>
          <TableCell className="w-28">{status}</TableCell>
          <TableCell className="w-24 justify-end">{amount}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

export default Example;
