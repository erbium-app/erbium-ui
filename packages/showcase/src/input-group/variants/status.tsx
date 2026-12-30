import { FieldDescription, FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { slugInputProps } from "@erbium/ui/components/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupStatus,
  InputGroupText,
} from "@erbium/ui/components/input-group";
import type { InputGroupStatusValue } from "@erbium/ui/components/input-group";
import { Effect } from "effect";

const minLength = 3;
const taken = new Set(["admin", "erbium", "sam"]);

/** Stands in for the request that looks the username up. */
const isTaken = async (username: string) => {
  await Effect.runPromise(Effect.sleep("600 millis"));

  return taken.has(username);
};

const statusOf = (
  username: string,
  meta: { isValid: boolean; isValidating: boolean }
): InputGroupStatusValue => {
  if (username.length < minLength) {
    return "idle";
  }

  if (meta.isValidating) {
    return "loading";
  }

  return meta.isValid ? "success" : "error";
};

export default function InputGroupStatusExample() {
  const form = useAppForm({ defaultValues: { username: "" } });

  return (
    <Form form={form} className="w-full max-w-sm">
      <form.AppField
        name="username"
        validators={{
          onChangeAsync: async ({ value }) =>
            value.length >= minLength && (await isTaken(value))
              ? `${value} is taken.`
              : undefined,
          onChangeAsyncDebounceMs: 300,
        }}
      >
        {(field) => {
          const { meta, value } = field.state;
          const status = statusOf(value, meta);

          return (
            <field.Field>
              <FieldLabel>Username</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  {...slugInputProps}
                  autoComplete="username"
                  value={value}
                  onBlur={field.handleBlur}
                  onValueChange={(next) => {
                    field.handleChange(next);
                  }}
                />
                <InputGroupAddon>
                  <InputGroupText>erbium.app/</InputGroupText>
                </InputGroupAddon>
                <InputGroupAddon align="inline-end">
                  <InputGroupStatus status={status}>
                    {status === "success" ? `${value} is available` : null}
                  </InputGroupStatus>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                At least 3 characters. “sam” is taken.
              </FieldDescription>
              <field.FieldError />
            </field.Field>
          );
        }}
      </form.AppField>
    </Form>
  );
}
