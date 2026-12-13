import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@erbium/ui/components/alert-dialog";
import { Button } from "@erbium/ui/components/button";
import { Effect } from "effect";
import { useId, useRef, useState } from "react";

export default function AlertDialogAsyncConfirmExample() {
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const attempts = useRef(0);

  // Stands in for a request that fails the first time and succeeds on retry.
  const deleteDraft = async () => {
    attempts.current += 1;
    await Effect.runPromise(Effect.sleep("1200 millis"));

    if (attempts.current === 1) {
      throw new Error("The server did not respond.");
    }
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // A pending delete keeps the dialog open, whether by Escape or Cancel.
        if (!pending) {
          setMessage("");
          setOpen(next);
        }
      }}
    >
      <AlertDialogTrigger render={<Button variant="outline" />}>
        Delete draft
      </AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete draft?</AlertDialogTitle>
          <AlertDialogDescription>
            The draft and its comments are removed for everyone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {message && (
          <p id={errorId} className="text-caption text-error">
            {message}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            variant="error"
            errorLabel="Not deleted"
            aria-describedby={message ? errorId : undefined}
            onStateChange={(state) => {
              setPending(state === "loading");
            }}
            onActionError={() => {
              setMessage(
                "Couldn’t delete the draft. Check your connection and try again."
              );
            }}
            onClick={async () => {
              setMessage("");
              await deleteDraft();
              setOpen(false);
            }}
          >
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
