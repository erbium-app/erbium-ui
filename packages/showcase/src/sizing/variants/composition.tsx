import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@erbium/ui/components/card";
import { FieldGroup } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { toast } from "@erbium/ui/components/toast";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { Option, Schema } from "effect";
import { useRef } from "react";

const ProjectSettings = Schema.Struct({
  name: Schema.Trim.check(
    Schema.isNonEmpty({ message: "Enter a project name." })
  ),
  team: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter a team." })),
});

const ProjectSettingsForm = Schema.toStandardSchemaV1(ProjectSettings);

type ProjectSettingsValues = typeof ProjectSettings.Type;

const defaultSettings: ProjectSettingsValues = {
  name: "Erbium",
  team: "Design systems",
};

const parseSettings = (
  value: ProjectSettingsValues
): ProjectSettingsValues | undefined => {
  const parsed = Schema.decodeUnknownOption(ProjectSettings)(value);

  return Option.isSome(parsed) ? parsed.value : undefined;
};

const sameSettings = (
  left: ProjectSettingsValues,
  right: ProjectSettingsValues
) => left.name === right.name && left.team === right.team;

const SettingsCard = ({ size }: { size: "default" | "sm" }) => {
  const saved = useRef(defaultSettings);

  const save = useDebouncer(
    (value: ProjectSettingsValues) => {
      const next = parseSettings(value);

      if (next === undefined || sameSettings(next, saved.current)) {
        return;
      }

      saved.current = next;
      toast.add({ id: "project-settings-saved", title: "Settings saved" });
    },
    { wait: 500 }
  );

  const form = useAppForm({
    defaultValues: defaultSettings,
    listeners: {
      onChange: ({ formApi }) => {
        save.maybeExecute(formApi.state.values);
      },
    },
    validators: { onChange: ProjectSettingsForm },
  });

  return (
    <Card size={size}>
      <Form form={form} className="contents">
        <CardHeader>
          <CardTitle>Project settings</CardTitle>
          <CardDescription>
            Panel size changes spacing, while text retains its role.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  label="Project name"
                  required
                />
              )}
            </form.AppField>
            <form.AppField name="team">
              {(field) => (
                <field.TextField autoComplete="off" label="Team" required />
              )}
            </form.AppField>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end text-metadata text-muted-foreground">
          Autosaves
        </CardFooter>
      </Form>
    </Card>
  );
};

export default function CompositionExample() {
  return (
    <div className="grid gap-section p-panel sm:grid-cols-2">
      {(["default", "sm"] as const).map((size) => (
        <SettingsCard key={size} size={size} />
      ))}
    </div>
  );
}
