import { Avatar, AvatarFallback } from "@erbium/ui/components/avatar";
import { Badge } from "@erbium/ui/components/badge";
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
import { FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@erbium/ui/components/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
import { toast } from "@erbium/ui/components/toast";
import { useRouter } from "@tanstack/react-router";
import { Schema } from "effect";
import { Fragment, useId, useState, useTransition } from "react";

import { SettingsPage } from "@/components/settings-page";
import { initialsOf } from "@/components/workspace-mark";
import { callApi } from "@/http/client";
import { InviteMember } from "@/workspaces/schema";
import type {
  MemberRole,
  WorkspaceMember,
  WorkspaceWithOrganization,
} from "@/workspaces/schema";

const InviteMemberForm = Schema.toStandardSchemaV1(InviteMember);

const roleLabels: Record<MemberRole, string> = {
  admin: "Admin",
  member: "Member",
  owner: "Owner",
};

const roles: readonly MemberRole[] = ["member", "admin", "owner"];

interface InviteFormValues {
  email: string;
  role: MemberRole;
}

const defaultInviteValues = (): InviteFormValues => ({
  email: "",
  role: "member",
});

const InviteMemberDialog = ({
  workspace,
}: {
  workspace: WorkspaceWithOrganization;
}) => {
  const [open, setOpen] = useState(false);
  const formId = useId();
  const roleSelectId = useId();
  const router = useRouter();

  const form = useAppForm({
    defaultValues: defaultInviteValues(),
    onSubmit: async ({ value }) => {
      try {
        const member = await callApi((api) =>
          api.workspaces.invite({
            params: { slug: workspace.slug },
            payload: value,
          })
        );

        toast.add({
          id: `member-invited-${member.id}`,
          title: "Member invited",
        });
        form.reset();
        setOpen(false);
        await router.invalidate();
      } catch (error) {
        toast.add({
          description: "They may already be a member.",
          id: "member-invite-error",
          title: "Could not invite",
          type: "error",
        });

        throw error;
      }
    },
    validators: { onDynamic: InviteMemberForm },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          form.reset();
        }

        setOpen(nextOpen);
      }}
    >
      <DialogTrigger
        render={
          <Button size="sm">
            <Icon name="plus" />
            Invite member
          </Button>
        }
      />
      <DialogPanel>
        <DialogHeader>
          <DialogTitle>Invite member</DialogTitle>
          <DialogDescription>
            Add someone to {workspace.name}.
          </DialogDescription>
        </DialogHeader>
        <DialogContent>
          <Form form={form} id={formId} className="grid gap-group">
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  autoComplete="email"
                  label="Email"
                  placeholder="name@example.com"
                  required
                  type="email"
                />
              )}
            </form.AppField>
            <form.AppField name="role">
              {(field) => (
                <field.Field>
                  <FieldLabel htmlFor={roleSelectId}>Role</FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value !== null) {
                        field.handleChange(value);
                      }
                    }}
                  >
                    <SelectTrigger
                      id={roleSelectId}
                      onBlur={field.handleBlur}
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role} value={role}>
                          {roleLabels[role]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <field.FieldError />
                </field.Field>
              )}
            </form.AppField>
          </Form>
        </DialogContent>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Cancel</Button>} />
          <form.AppForm>
            <form.SubmitButton form={formId}>Send invite</form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogPanel>
    </Dialog>
  );
};

const MemberRow = ({
  member,
  currentUserId,
  isOnlyOwner,
  workspaceSlug,
}: {
  member: WorkspaceMember;
  currentUserId: string;
  isOnlyOwner: boolean;
  workspaceSlug: string;
}) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const changeRole = (value: MemberRole | null) => {
    if (value === null || value === member.role) {
      return;
    }

    startTransition(async () => {
      try {
        await callApi((api) =>
          api.workspaces.updateMember({
            params: { memberId: member.id, slug: workspaceSlug },
            payload: { role: value },
          })
        );

        toast.add({
          id: `member-role-${member.id}`,
          title: "Role updated",
        });
        await router.invalidate();
      } catch {
        toast.add({
          description: "Keep at least one owner.",
          id: `member-role-error-${member.id}`,
          title: "Could not update role",
          type: "error",
        });
      }
    });
  };

  return (
    <Item>
      <ItemMedia>
        <Avatar>
          <AvatarFallback>{initialsOf(member.name)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {member.name}
          {member.userId === currentUserId && (
            <Badge variant="secondary">You</Badge>
          )}
        </ItemTitle>
        <ItemDescription>{member.email}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Select value={member.role} onValueChange={changeRole}>
          <SelectTrigger
            size="sm"
            aria-label={`Role for ${member.name}`}
            className="w-28"
            disabled={pending || isOnlyOwner}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((role) => (
              <SelectItem key={role} value={role}>
                {roleLabels[role]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </ItemActions>
    </Item>
  );
};

/** Workspace members and their roles. */
const SettingsMembers = ({
  workspace,
  members,
  currentUserId,
}: {
  workspace: WorkspaceWithOrganization;
  members: readonly WorkspaceMember[];
  currentUserId: string;
}) => {
  const ownerCount = members.filter((member) => member.role === "owner").length;

  return (
    <SettingsPage
      title="Members"
      actions={<InviteMemberDialog workspace={workspace} />}
    >
      <ItemGroup variant="panel">
        {members.map((member, index) => (
          <Fragment key={member.id}>
            {index > 0 && <ItemSeparator />}
            <MemberRow
              member={member}
              currentUserId={currentUserId}
              isOnlyOwner={member.role === "owner" && ownerCount === 1}
              workspaceSlug={workspace.slug}
            />
          </Fragment>
        ))}
      </ItemGroup>
    </SettingsPage>
  );
};

export { SettingsMembers, roleLabels };
