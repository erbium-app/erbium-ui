import { CopyButton } from "@erbium/ui/blocks/copy-button";
import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui/components/dialog";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@erbium/ui/components/input-group";
import { Effect, Schema } from "effect";
import { useId, useState } from "react";

const Key = Schema.Struct({
  name: Schema.Trim.check(Schema.isNonEmpty({ message: "Name the key." })),
});

const CreateKey = ({ onCreate }: { onCreate: (key: string) => void }) => {
  const formId = useId();

  const form = useAppForm({
    defaultValues: { name: "" },
    onSubmit: async () => {
      // Stands in for the request that creates the key.
      await Effect.runPromise(Effect.sleep("450 millis"));
      onCreate("erb_live_8Q2vX4mT7kR1nW5z");
    },
    validators: { onDynamic: Schema.toStandardSchemaV1(Key) },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle>Create an API key</DialogTitle>
        <DialogDescription>
          Name it after the place that will use it.
        </DialogDescription>
      </DialogHeader>
      <DialogContent>
        <Form form={form} id={formId}>
          <form.AppField name="name">
            {(field) => (
              <field.TextField label="Name" autoComplete="off" required />
            )}
          </form.AppField>
        </Form>
      </DialogContent>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <form.AppForm>
          <form.SubmitButton form={formId}>Create key</form.SubmitButton>
        </form.AppForm>
      </DialogFooter>
    </>
  );
};

const ShowKey = ({ value }: { value: string }) => (
  <>
    <DialogHeader>
      <DialogTitle>Copy your API key</DialogTitle>
      <DialogDescription>
        This is the only time it is shown. Keep it somewhere safe.
      </DialogDescription>
    </DialogHeader>
    <DialogContent>
      <Field>
        <FieldLabel>API key</FieldLabel>
        <InputGroup>
          <InputGroupInput
            autoFocus
            readOnly
            value={value}
            className="font-mono"
            onFocus={(event) => {
              event.currentTarget.select();
            }}
          />
          <InputGroupAddon align="inline-end">
            <CopyButton
              aria-label="Copy API key"
              value={value}
              render={<InputGroupButton variant="embedded" size="icon-xs" />}
            />
          </InputGroupAddon>
        </InputGroup>
      </Field>
    </DialogContent>
    <DialogFooter>
      <DialogClose render={<Button />}>Done</DialogClose>
    </DialogFooter>
  </>
);

export default function DialogApiKeyExample() {
  const [key, setKey] = useState<string>();

  return (
    <Dialog
      onOpenChangeComplete={(open) => {
        // Forget the key once the dialog has closed, not while it closes.
        if (!open) {
          setKey(undefined);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        Create API key
      </DialogTrigger>
      <DialogPanel>
        {key === undefined ? (
          <CreateKey onCreate={setKey} />
        ) : (
          <ShowKey value={key} />
        )}
      </DialogPanel>
    </Dialog>
  );
}
