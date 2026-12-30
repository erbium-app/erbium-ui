import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@erbium/ui/components/table";

export interface PlaygroundArgs {
  rows: number;
  caption: string;
}

export const PlaygroundTable = ({ rows, caption }: PlaygroundArgs) => (
  <Table className="w-80">
    <TableCaption>{caption}</TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead>Item</TableHead>
        <TableHead>Value</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {Array.from({ length: rows }, (_, index) => (
        <TableRow key={index}>
          <TableCell>Item {index + 1}</TableCell>
          <TableCell>{index + 1}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);
