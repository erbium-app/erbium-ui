import { Schema } from "effect";

/** A member's role in a workspace, modelled after Better Auth's organization roles. */
export const MemberRoleSchema = Schema.Literals(["owner", "admin", "member"]);

export type MemberRole = typeof MemberRoleSchema.Type;

/** The signed-in person. A mock of Better Auth's session user. */
export const UserSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  email: Schema.String,
});

export type User = typeof UserSchema.Type;

/** An organization owns workspaces. A mock of Better Auth's organization. */
export const OrganizationSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  slug: Schema.String,
});

export type Organization = typeof OrganizationSchema.Type;

/** A workspace as the store keeps it. */
export const WorkspaceSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  slug: Schema.String,
  description: Schema.String,
  organizationId: Schema.String,
});

export type Workspace = typeof WorkspaceSchema.Type;

/** A workspace with the organization that owns it. */
export const WorkspaceWithOrganizationSchema = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  slug: Schema.String,
  description: Schema.String,
  organization: OrganizationSchema,
});

export type WorkspaceWithOrganization =
  typeof WorkspaceWithOrganizationSchema.Type;

/** A member of a workspace, with the person it stands for. */
export const WorkspaceMemberSchema = Schema.Struct({
  id: Schema.String,
  userId: Schema.String,
  name: Schema.String,
  email: Schema.String,
  role: MemberRoleSchema,
  /** Milliseconds since the epoch. */
  joinedAt: Schema.Number,
});

export type WorkspaceMember = typeof WorkspaceMemberSchema.Type;

/** The session user and everything the sidebar switcher lists. */
export const AccountSchema = Schema.Struct({
  user: UserSchema,
  organizations: Schema.Array(OrganizationSchema),
  workspaces: Schema.Array(WorkspaceWithOrganizationSchema),
});

export type Account = typeof AccountSchema.Type;

const WorkspaceName = Schema.Trim.check(
  Schema.isNonEmpty({ message: "Enter a workspace name." })
);

const WorkspaceSlug = Schema.Trim.check(
  Schema.makeFilter((value) =>
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)
      ? undefined
      : "Use lowercase letters, numbers, and hyphens."
  )
);

const isEmail = (value: string) => {
  const at = value.indexOf("@");

  if (at <= 0 || at !== value.lastIndexOf("@")) {
    return false;
  }

  const domain = value.slice(at + 1);
  const dot = domain.indexOf(".");

  return (
    dot > 0 &&
    dot < domain.length - 1 &&
    !/\s/u.test(`${value.slice(0, at)}${domain}`)
  );
};

const Email = Schema.Trim.check(
  Schema.makeFilter((value) =>
    isEmail(value) ? undefined : "Enter a valid email address."
  )
);

const PersonName = Schema.Trim.check(
  Schema.isNonEmpty({ message: "Enter a name." })
);

/** The fields a workspace's general settings change. */
export const UpdateWorkspace = Schema.Struct({
  name: WorkspaceName,
  slug: WorkspaceSlug,
});

export const CreateWorkspace = Schema.Struct({
  name: WorkspaceName,
  organizationId: Schema.String,
});

export const UpdateProfile = Schema.Struct({
  name: PersonName,
  email: Email,
});

export const InviteMember = Schema.Struct({
  email: Email,
  role: MemberRoleSchema,
});

export const UpdateMemberRole = Schema.Struct({
  role: MemberRoleSchema,
});

/** Whether a string is one of the workspace roles. */
export const isMemberRole = (value: unknown): value is MemberRole =>
  Schema.is(MemberRoleSchema)(value);
