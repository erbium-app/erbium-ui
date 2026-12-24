import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@erbium/ui-native/components/alert-dialog";
import { Button } from "@erbium/ui-native/components/button";

const Example = () => (
  <AlertDialog>
    <AlertDialogTrigger
      render={
        <Button className="self-center" variant="outline">
          Leave page
        </Button>
      }
    />
    <AlertDialogContent size="sm">
      <AlertDialogHeader>
        <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
        <AlertDialogDescription>Your draft is lost.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Stay</AlertDialogCancel>
        <AlertDialogCancel variant="default">Leave</AlertDialogCancel>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default Example;
