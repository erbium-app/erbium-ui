import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@erbium/ui/components/table";

interface Invoice {
  invoice: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: number;
}

const invoices: Invoice[] = [
  {
    invoice: "INV001",
    paymentMethod: "بطاقة ائتمانية",
    paymentStatus: "مدفوع",
    totalAmount: 250,
  },
  {
    invoice: "INV002",
    paymentMethod: "PayPal",
    paymentStatus: "قيد الانتظار",
    totalAmount: 150,
  },
  {
    invoice: "INV003",
    paymentMethod: "تحويل بنكي",
    paymentStatus: "غير مدفوع",
    totalAmount: 350,
  },
  {
    invoice: "INV004",
    paymentMethod: "بطاقة ائتمانية",
    paymentStatus: "مدفوع",
    totalAmount: 450,
  },
];

const currency = new Intl.NumberFormat("ar", {
  currency: "USD",
  style: "currency",
});

const total = invoices.reduce((sum, { totalAmount }) => sum + totalAmount, 0);

// Logical classes (`text-end`) follow the reading direction, so the same markup lays out
// correctly in both LTR and RTL.
export default function TableRtlExample() {
  return (
    <Table dir="rtl">
      <TableCaption>قائمة بفواتيرك الأخيرة.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>الفاتورة</TableHead>
          <TableHead>الحالة</TableHead>
          <TableHead>الطريقة</TableHead>
          <TableHead className="text-end">المبلغ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-end tabular-nums">
              {currency.format(invoice.totalAmount)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>المجموع</TableCell>
          <TableCell className="text-end tabular-nums">
            {currency.format(total)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
