import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableRow,
} from "@erbium/ui-native/components/table";

const Example = () => (
  <Table>
    <TableBody>
      <TableRow>
        <TableCell className="flex-1">Room, two nights</TableCell>
        <TableCell className="w-24 justify-end">$240</TableCell>
      </TableRow>
      <TableRow selected>
        <TableCell className="flex-1">Breakfast</TableCell>
        <TableCell className="w-24 justify-end">$30</TableCell>
      </TableRow>
    </TableBody>
    <TableFooter>
      <TableRow>
        <TableCell className="flex-1">Total</TableCell>
        <TableCell className="w-24 justify-end">$270</TableCell>
      </TableRow>
    </TableFooter>
  </Table>
);

export default Example;
