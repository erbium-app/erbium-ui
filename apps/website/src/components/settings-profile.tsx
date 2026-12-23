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
import { UpdateProfile } from "@/workspaces/schema";
import type { User } from "@/workspaces/schema";

const UpdateProfileForm = Schema.toStandardSchemaV1(UpdateProfile);

type ProfileValues = typeof UpdateProfile.Type;

const parseProfile = (value: ProfileValues): ProfileValues | undefined => {
  const parsed = Schema.decodeUnknownOption(UpdateProfile)(value);

  return Option.isSome(parsed) ? parsed.value : undefined;
};

const sameProfile = (left: ProfileValues, right: ProfileValues) =>
  left.name === right.name && left.email === right.email;

const ProfileForm = ({ user }: { user: User }) => {
  const initial: ProfileValues = { email: user.email, name: user.name };

  const save = useSettingsAutosave({
    initial,
    equal: sameProfile,
    parse: parseProfile,
    save: () => {
      toast.add({ id: "profile-saved", title: "Profile saved" });
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    listeners: {
      onChange: ({ formApi }) => {
        save.maybeExecute(formApi.state.values);
      },
    },
    validators: { onChange: UpdateProfileForm },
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
                  autoComplete="name"
                  className="w-56 max-w-full"
                  placeholder="Ada Lovelace"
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
        <form.AppField name="email">
          {(field) => (
            <Item render={<field.Field orientation="horizontal" />}>
              <ItemContent>
                <ItemTitle>
                  <FieldLabel>Email</FieldLabel>
                </ItemTitle>
                <field.FieldError />
              </ItemContent>
              <ItemActions>
                <Input
                  autoComplete="email"
                  className="w-56 max-w-full"
                  placeholder="ada@erbium.app"
                  required
                  type="email"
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

/** Personal profile settings. */
const SettingsProfile = ({ user }: { user: User }) => (
  <SettingsPage title="Profile">
    <ProfileForm key={`${user.name}:${user.email}`} user={user} />
  </SettingsPage>
);

export { SettingsProfile };
