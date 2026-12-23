import { FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Input } from "@erbium/ui/components/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui/components/item";
import { toast } from "@erbium/ui/components/toast";
import { Option, Schema } from "effect";

import { useSettingsAutosave } from "@/components/settings-autosave";
import { SettingsPage } from "@/components/settings-page";
import { UpdateWorkspace } from "@/workspaces/schema";
import type { WorkspaceWithOrganization } from "@/workspaces/schema";

const UpdateWorkspaceForm = Schema.toStandardSchemaV1(UpdateWorkspace);

type WorkspaceValues = typeof UpdateWorkspace.Type;

const parseWorkspace = (
  value: WorkspaceValues
): WorkspaceValues | undefined => {
  const parsed = Schema.decodeUnknownOption(UpdateWorkspace)(value);

  return Option.isSome(parsed) ? parsed.value : undefined;
};

const sameWorkspace = (left: WorkspaceValues, right: WorkspaceValues) =>
  left.name === right.name && left.slug === right.slug;

const GeneralForm = ({
  workspace,
}: {
  workspace: WorkspaceWithOrganization;
}) => {
  const initial: WorkspaceValues = {
    name: workspace.name,
    slug: workspace.slug,
  };

  const save = useSettingsAutosave({
    initial,
    equal: sameWorkspace,
    parse: parseWorkspace,
    save: () => {
      toast.add({ id: "workspace-saved", title: "Workspace saved" });
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    listeners: {
      onChange: ({ formApi }) => {
        save.maybeExecute(formApi.state.values);
      },
    },
    validators: { onChange: UpdateWorkspaceForm },
  });

  return (
    <Form form={form} className="contents">
      <ItemGroup variant="panel">
        <form.AppField name="name">
          {(field) => (
            <Item render={<field.Field orientation="horizontal" />}>
              <ItemContent>
                <ItemTitle>
                  <FieldLabel>Name</FieldLabel>
                </ItemTitle>
                <field.FieldError />
              </ItemContent>
              <ItemActions>
                <Input
                  autoComplete="off"
                  className="w-56 max-w-full"
                  placeholder="Atlas"
                  required
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.target.value);
                  }}
                />
              </ItemActions>
            </Item>
          )}
        </form.AppField>
        <ItemSeparator />
        <form.AppField name="slug">
          {(field) => (
            <Item render={<field.Field orientation="horizontal" />}>
              <ItemContent>
                <ItemTitle>
                  <FieldLabel>URL</FieldLabel>
                </ItemTitle>
                <field.FieldError />
              </ItemContent>
              <ItemActions>
                <Input
                  autoComplete="off"
                  className="w-56 max-w-full"
                  placeholder="atlas"
                  required
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.target.value);
                  }}
                />
              </ItemActions>
            </Item>
          )}
        </form.AppField>
      </ItemGroup>
    </Form>
  );
};

/** The workspace's general settings: its name and URL. */
const SettingsGeneral = ({
  workspace,
}: {
  workspace: WorkspaceWithOrganization;
}) => (
  <SettingsPage title="General">
    <GeneralForm
      key={`${workspace.id}:${workspace.name}:${workspace.slug}`}
      workspace={workspace}
    />
  </SettingsPage>
);

export { SettingsGeneral };
