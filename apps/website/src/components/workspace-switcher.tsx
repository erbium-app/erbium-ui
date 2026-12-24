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
} from "@erbium/ui/components/dialog";
import { FieldLabel } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
} from "@erbium/ui/components/sidebar";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { toast } from "@erbium/ui/components/toast";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { Schema } from "effect";
import { useId, useRef, useState } from "react";

import { WorkspaceMark } from "@/components/workspace-mark";
import { callApi } from "@/http/client";
import { CreateWorkspace } from "@/workspaces/schema";
import type {
  Organization,
  WorkspaceWithOrganization,
} from "@/workspaces/schema";

const CreateWorkspaceForm = Schema.toStandardSchemaV1(CreateWorkspace);

const CreateWorkspaceDialog = ({
  open,
  onOpenChange,
  organizations,
  defaultOrganizationId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizations: readonly Organization[];
  defaultOrganizationId: string;
}) => {
  const formId = useId();
  const organizationSelectId = useId();
  const router = useRouter();
  const navigate = useNavigate();

  const form = useAppForm({
    defaultValues: {
      name: "",
      organizationId: defaultOrganizationId,
    },
    onSubmit: async ({ value }) => {
      try {
        const created = await callApi((api) =>
          api.workspaces.create({ payload: value })
        );

        toast.add({
          description: `${created.name} is ready.`,
          id: "workspace-created",
          title: "Workspace created",
        });
        form.reset();
        onOpenChange(false);
        await router.invalidate();
        await navigate({
          params: { workspaceSlug: created.slug },
          to: "/w/$workspaceSlug",
        });
      } catch (error) {
        toast.add({
          description: "Try another name or organization.",
          id: "workspace-create-error",
          title: "Could not create workspace",
          type: "error",
        });

        throw error;
      }
    },
    validators: { onDynamic: CreateWorkspaceForm },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          form.reset();
        }

        onOpenChange(nextOpen);
      }}
    >
      <DialogPanel>
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>
            Workspaces hold chats and members under one organization.
          </DialogDescription>
        </DialogHeader>
        <DialogContent>
          <Form form={form} id={formId} className="grid gap-group">
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  label="Name"
                  placeholder="Nova"
                  required
                />
              )}
            </form.AppField>
            <form.AppField name="organizationId">
              {(field) => (
                <field.Field>
                  <FieldLabel htmlFor={organizationSelectId}>
                    Organization
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value !== null) {
                        field.handleChange(value);
                      }
                    }}
                  >
                    <SelectTrigger
                      id={organizationSelectId}
                      onBlur={field.handleBlur}
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((organization) => (
                        <SelectItem
                          key={organization.id}
                          value={organization.id}
                        >
                          {organization.name}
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
            <form.SubmitButton form={formId}>
              Create workspace
            </form.SubmitButton>
          </form.AppForm>
        </DialogFooter>
      </DialogPanel>
    </Dialog>
  );
};

/**
 * The workspace switcher at the top of the sidebar: the current workspace opens a menu of every
 * workspace grouped by organization, workspace settings, creating a workspace, and the personal
 * menu for settings and signing out.
 */
const WorkspaceSwitcher = ({
  organizations,
  workspace,
  workspaces,
}: {
  organizations: readonly Organization[];
  workspace: WorkspaceWithOrganization;
  workspaces: readonly WorkspaceWithOrganization[];
}) => {
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  // Actions that move or remove the trigger wait for the menu to finish closing, so the popup
  // never animates its last frames against an anchor that has already moved or disappeared.
  const afterClose = useRef<(() => void) | null>(null);

  const deferUntilClosed = (action: () => void) => {
    afterClose.current = action;
  };

  const switchWorkspace = (value: string) => {
    if (value === workspace.slug) {
      return;
    }

    deferUntilClosed(() => {
      void navigate({
        params: { workspaceSlug: value },
        to: "/w/$workspaceSlug",
      });
    });
  };

  return (
    <>
      <SidebarList>
        <SidebarItem>
          <Menu
            onOpenChange={(open) => {
              if (open) {
                afterClose.current = null;
              }
            }}
            onOpenChangeComplete={(open) => {
              if (open) {
                return;
              }

              const action = afterClose.current;
              afterClose.current = null;
              action?.();
            }}
          >
            <SidebarItemButton render={<MenuTrigger />}>
              <WorkspaceMark
                name={workspace.name}
                className="-ms-0.75 size-5 rounded-md"
              />
              <SidebarItemLabel>{workspace.name}</SidebarItemLabel>
              <RotatingChevron />
            </SidebarItemButton>
            <MenuContent align="start" side="bottom" className="min-w-60">
              <MenuList>
                {organizations.map((organization) => {
                  const members = workspaces.filter(
                    (item) => item.organization.id === organization.id
                  );

                  return members.length === 0 ? null : (
                    <MenuGroup key={organization.id}>
                      <MenuLabel>{organization.name}</MenuLabel>
                      <MenuRadioGroup
                        value={workspace.slug}
                        onValueChange={switchWorkspace}
                      >
                        {members.map((item) => (
                          <MenuRadioItem
                            key={item.id}
                            value={item.slug}
                            closeOnClick
                            className="gap-related"
                          >
                            <WorkspaceMark
                              name={item.name}
                              className="size-5 rounded-md"
                            />
                            {item.name}
                          </MenuRadioItem>
                        ))}
                      </MenuRadioGroup>
                    </MenuGroup>
                  );
                })}
                <MenuSeparator />
                <MenuGroup>
                  <MenuItem
                    onClick={() => {
                      deferUntilClosed(() => {
                        void navigate({
                          params: { workspaceSlug: workspace.slug },
                          to: "/w/$workspaceSlug/settings/general",
                        });
                      });
                    }}
                  >
                    <Icon name="settings-01" />
                    Workspace settings
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      deferUntilClosed(() => {
                        setCreating(true);
                      });
                    }}
                  >
                    <Icon name="plus" />
                    Create workspace
                  </MenuItem>
                </MenuGroup>
                <MenuSeparator />
                <MenuGroup>
                  <MenuItem
                    onClick={() => {
                      deferUntilClosed(() => {
                        void navigate({
                          params: { workspaceSlug: workspace.slug },
                          to: "/w/$workspaceSlug/settings/profile",
                        });
                      });
                    }}
                  >
                    <Icon name="user" />
                    Personal settings
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      toast.add({
                        description: "This demo keeps you signed in.",
                        id: "sign-out",
                        title: "Sign out",
                        type: "info",
                      });
                    }}
                  >
                    <Icon name="log-out" />
                    Sign out
                  </MenuItem>
                </MenuGroup>
              </MenuList>
            </MenuContent>
          </Menu>
        </SidebarItem>
      </SidebarList>
      <CreateWorkspaceDialog
        key={workspace.organization.id}
        open={creating}
        onOpenChange={setCreating}
        organizations={organizations}
        defaultOrganizationId={workspace.organization.id}
      />
    </>
  );
};

export { WorkspaceSwitcher };
