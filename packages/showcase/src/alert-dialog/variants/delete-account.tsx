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
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Effect } from "effect";
import { useState } from "react";

const DeleteAccount = ({ onDeleted }: { onDeleted: () => void }) => {
  const form = useAppForm({
    defaultValues: { password: "" },
    onSubmit: onDeleted,
    validators: {
      // Stands in for the request that checks the password and deletes the account.
      onSubmitAsync: async ({ value }) => {
        await Effect.runPromise(Effect.sleep("450 millis"));

        return value.password === "password"
          ? undefined
          : { fields: { password: "Wrong password. Try “password”." } };
      },
    },
  });

  return (
    <Form form={form} className="contents">
      <form.AppField name="password">
        {(field) => <field.PasswordField label="Password" required />}
      </form.AppField>
      <form.FormError />
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <form.SubmitButton variant="error">Delete account</form.SubmitButton>
      </AlertDialogFooter>
    </Form>
  );
};

export default function AlertDialogDeleteAccountExample() {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="error" />}>
        Delete account
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Your projects and files are deleted with it. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <DeleteAccount
          onDeleted={() => {
            setOpen(false);
          }}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
