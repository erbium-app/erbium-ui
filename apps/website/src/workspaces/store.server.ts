import type {
  Account,
  MemberRole,
  Organization,
  UpdateProfile,
  UpdateWorkspace,
  User,
  Workspace,
  WorkspaceMember,
  WorkspaceWithOrganization,
} from "./schema";

/*
 * A mock of the Better Auth organization model: a session user, the organizations they belong
 * to, and workspaces owned by those organizations with their own members and roles. Like the
 * chat store, it lives on `globalThis`, so it survives hot reloads and resets when the server
 * restarts. Replace these functions and the HTTP API with Better Auth and a database.
 */

interface OrganizationMemberRecord {
  id: string;
  organizationId: string;
  userId: string;
  role: "owner" | "admin" | "member";
}

interface WorkspaceMemberRecord {
  id: string;
  workspaceId: string;
  userId: string;
  role: MemberRole;
  joinedAt: number;
}

interface WorkspaceStore {
  currentUserId: string;
  users: Map<string, User>;
  organizations: Map<string, Organization>;
  organizationMembers: OrganizationMemberRecord[];
  workspaces: Map<string, Workspace>;
  workspaceMembers: WorkspaceMemberRecord[];
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumWorkspaces: WorkspaceStore | undefined;
}

const ada = "user-ada";
const grace = "user-grace";
const linus = "user-linus";
const maya = "user-maya";
const kai = "user-kai";
const erbium = "org-erbium";
const northwind = "org-northwind";

const byId = <Item extends { id: string }>(items: readonly Item[]) =>
  new Map(items.map((item) => [item.id, item]));

const seed = (): WorkspaceStore => {
  const users: readonly User[] = [
    { id: ada, name: "Ada Lovelace", email: "ada@erbium.app" },
    { id: grace, name: "Grace Hopper", email: "grace@erbium.app" },
    { id: linus, name: "Linus Torvalds", email: "linus@erbium.app" },
    { id: maya, name: "Maya Chen", email: "maya@erbium.app" },
    { id: kai, name: "Kai Nakamura", email: "kai@erbium.app" },
  ];

  const organizations: readonly Organization[] = [
    { id: erbium, name: "Erbium Labs", slug: "erbium-labs" },
    { id: northwind, name: "Northwind Studio", slug: "northwind" },
  ];

  const organizationMembers: OrganizationMemberRecord[] = [
    { id: "org-member-1", organizationId: erbium, role: "owner", userId: ada },
    {
      id: "org-member-2",
      organizationId: erbium,
      role: "admin",
      userId: grace,
    },
    {
      id: "org-member-3",
      organizationId: erbium,
      role: "member",
      userId: linus,
    },
    {
      id: "org-member-4",
      organizationId: northwind,
      role: "owner",
      userId: ada,
    },
    {
      id: "org-member-5",
      organizationId: northwind,
      role: "member",
      userId: linus,
    },
  ];

  const workspaces: readonly Workspace[] = [
    {
      id: "ws-atlas",
      name: "Atlas",
      slug: "atlas",
      description: "Product design and research",
      organizationId: erbium,
    },
    {
      id: "ws-beacon",
      name: "Beacon",
      slug: "beacon",
      description: "Growth experiments",
      organizationId: erbium,
    },
    {
      id: "ws-comet",
      name: "Comet",
      slug: "comet",
      description: "Client delivery",
      organizationId: northwind,
    },
  ];

  const joined = Date.now() - 1000 * 60 * 60 * 24 * 12;

  const workspaceMembers: WorkspaceMemberRecord[] = [
    {
      joinedAt: joined,
      id: "ws-member-1",
      role: "owner",
      userId: ada,
      workspaceId: "ws-atlas",
    },
    {
      joinedAt: joined + 1,
      id: "ws-member-2",
      role: "admin",
      userId: grace,
      workspaceId: "ws-atlas",
    },
    {
      joinedAt: joined + 2,
      id: "ws-member-3",
      role: "member",
      userId: linus,
      workspaceId: "ws-atlas",
    },
    {
      joinedAt: joined + 3,
      id: "ws-member-4",
      role: "member",
      userId: maya,
      workspaceId: "ws-atlas",
    },
    {
      joinedAt: joined + 4,
      id: "ws-member-5",
      role: "admin",
      userId: ada,
      workspaceId: "ws-beacon",
    },
    {
      joinedAt: joined + 5,
      id: "ws-member-6",
      role: "owner",
      userId: grace,
      workspaceId: "ws-beacon",
    },
    {
      joinedAt: joined + 6,
      id: "ws-member-7",
      role: "member",
      userId: kai,
      workspaceId: "ws-beacon",
    },
    {
      joinedAt: joined + 7,
      id: "ws-member-8",
      role: "owner",
      userId: ada,
      workspaceId: "ws-comet",
    },
    {
      joinedAt: joined + 8,
      id: "ws-member-9",
      role: "member",
      userId: linus,
      workspaceId: "ws-comet",
    },
  ];

  return {
    currentUserId: ada,
    organizations: byId(organizations),
    users: byId(users),
    workspaces: byId(workspaces),
    organizationMembers,
    workspaceMembers,
  };
};

globalThis.erbiumWorkspaces ??= seed();

const store = globalThis.erbiumWorkspaces;

const organizationOf = (workspace: Workspace) =>
  store.organizations.get(workspace.organizationId);

const withOrganization = (
  workspace: Workspace
): WorkspaceWithOrganization | undefined => {
  const organization = organizationOf(workspace);

  if (organization === undefined) {
    return undefined;
  }

  const { organizationId: _organizationId, ...fields } = workspace;

  return { ...fields, organization };
};

const memberOf = (
  record: WorkspaceMemberRecord
): WorkspaceMember | undefined => {
  const user = store.users.get(record.userId);

  if (user === undefined) {
    return undefined;
  }

  return {
    email: user.email,
    id: record.id,
    joinedAt: record.joinedAt,
    name: user.name,
    role: record.role,
    userId: record.userId,
  };
};

const memberRecordsOf = (workspaceId: string) =>
  store.workspaceMembers.filter((member) => member.workspaceId === workspaceId);

/** The signed-in user. A fixed session until Better Auth replaces it. */
export const currentUser = (): User => {
  const user = store.users.get(store.currentUserId);

  if (user === undefined) {
    throw new Error("The seeded session user is missing.");
  }

  return user;
};

const workspacesFor = (userId: string) => {
  const workspaceIds = new Set<string>();

  for (const member of store.workspaceMembers) {
    if (member.userId === userId) {
      workspaceIds.add(member.workspaceId);
    }
  }

  const workspaces: WorkspaceWithOrganization[] = [];

  for (const workspace of store.workspaces.values()) {
    if (!workspaceIds.has(workspace.id)) {
      continue;
    }

    const withOrg = withOrganization(workspace);

    if (withOrg !== undefined) {
      workspaces.push(withOrg);
    }
  }

  return workspaces;
};

/** Everything the sidebar needs before a workspace is open. */
export const readAccount = (): Account => {
  const user = currentUser();

  const organizations: Organization[] = [];

  for (const member of store.organizationMembers) {
    if (member.userId !== user.id) {
      continue;
    }

    const organization = store.organizations.get(member.organizationId);

    if (organization !== undefined) {
      organizations.push(organization);
    }
  }

  return {
    organizations,
    user,
    workspaces: workspacesFor(user.id),
  };
};

export const findWorkspace = (slug: string) =>
  [...store.workspaces.values()].find((workspace) => workspace.slug === slug);

export const findWorkspaceWithOrganization = (slug: string) => {
  const workspace = findWorkspace(slug);

  return workspace === undefined ? undefined : withOrganization(workspace);
};

/** A workspace's members, owners first and then by name. */
export const listWorkspaceMembers = (
  workspaceSlug: string
): WorkspaceMember[] | undefined => {
  const workspace = findWorkspace(workspaceSlug);

  if (workspace === undefined) {
    return undefined;
  }

  const order: Record<MemberRole, number> = { admin: 1, member: 2, owner: 0 };

  return memberRecordsOf(workspace.id)
    .map(memberOf)
    .filter((member): member is WorkspaceMember => member !== undefined)
    .toSorted(
      (a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name)
    );
};

const trimHyphens = (value: string) => {
  let start = 0;
  let end = value.length;

  while (start < end && value[start] === "-") {
    start += 1;
  }

  while (end > start && value[end - 1] === "-") {
    end -= 1;
  }

  return value.slice(start, end);
};

const slugify = (name: string) => {
  const slug = trimHyphens(name.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-"));

  return slug === "" ? "workspace" : slug;
};

const uniqueSlug = (name: string) => {
  const base = slugify(name);
  let slug = base;
  let suffix = 2;

  while (findWorkspace(slug) !== undefined) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  return slug;
};

/** Adds a workspace to an organization, with the session user as its owner. */
export const createWorkspace = (
  name: string,
  organizationId: string
): WorkspaceWithOrganization | undefined => {
  if (!store.organizations.has(organizationId)) {
    return undefined;
  }

  const workspace: Workspace = {
    description: "",
    id: `ws-${crypto.randomUUID()}`,
    slug: uniqueSlug(name),
    organizationId,
    name,
  };

  store.workspaces.set(workspace.id, workspace);
  store.workspaceMembers.push({
    id: `ws-member-${crypto.randomUUID()}`,
    joinedAt: Date.now(),
    role: "owner",
    userId: store.currentUserId,
    workspaceId: workspace.id,
  });

  return withOrganization(workspace);
};

export const updateWorkspace = (
  currentSlug: string,
  changes: typeof UpdateWorkspace.Type
):
  | { workspace: WorkspaceWithOrganization }
  | { reason: "not-found" | "slug-taken" } => {
  const workspace = findWorkspace(currentSlug);

  if (workspace === undefined) {
    return { reason: "not-found" };
  }

  const taken = [...store.workspaces.values()].find(
    (candidate) =>
      candidate.id !== workspace.id && candidate.slug === changes.slug
  );

  if (taken !== undefined) {
    return { reason: "slug-taken" };
  }

  const updated: Workspace = {
    ...workspace,
    name: changes.name,
    slug: changes.slug,
  };

  store.workspaces.set(workspace.id, updated);

  const result = withOrganization(updated);

  if (result === undefined) {
    throw new Error("A workspace lost its organization.");
  }

  return { workspace: result };
};

export const updateProfile = (
  changes: typeof UpdateProfile.Type
): { user: User } | { reason: "email-taken" } => {
  const user = currentUser();

  const taken = [...store.users.values()].find(
    (candidate) =>
      candidate.id !== user.id &&
      candidate.email.toLowerCase() === changes.email.toLowerCase()
  );

  if (taken !== undefined) {
    return { reason: "email-taken" };
  }

  const updated: User = { ...user, email: changes.email, name: changes.name };

  store.users.set(user.id, updated);

  return { user: updated };
};

const displayNameOf = (email: string) => {
  const local = email.split("@", 1)[0] ?? "New member";

  return local
    .split(/[._-]+/u)
    .filter((part) => part !== "")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

export const inviteWorkspaceMember = (
  workspaceSlug: string,
  email: string,
  role: MemberRole
): { member: WorkspaceMember } | { reason: "not-found" | "already-member" } => {
  const workspace = findWorkspace(workspaceSlug);

  if (workspace === undefined) {
    return { reason: "not-found" };
  }

  const normalized = email.toLowerCase();

  let user = [...store.users.values()].find(
    (candidate) => candidate.email.toLowerCase() === normalized
  );

  const existingId = user?.id;

  if (
    existingId !== undefined &&
    memberRecordsOf(workspace.id).some((member) => member.userId === existingId)
  ) {
    return { reason: "already-member" };
  }

  if (user === undefined) {
    user = {
      email: normalized,
      id: `user-${crypto.randomUUID()}`,
      name: displayNameOf(normalized),
    };

    store.users.set(user.id, user);
  }

  const record: WorkspaceMemberRecord = {
    id: `ws-member-${crypto.randomUUID()}`,
    joinedAt: Date.now(),
    userId: user.id,
    workspaceId: workspace.id,
    role,
  };

  store.workspaceMembers.push(record);

  const member = memberOf(record);

  if (member === undefined) {
    throw new Error("An invited member lost its user.");
  }

  return { member };
};

export const updateWorkspaceMemberRole = (
  workspaceSlug: string,
  memberId: string,
  role: MemberRole
): { member: WorkspaceMember } | { reason: "not-found" | "last-owner" } => {
  const workspace = findWorkspace(workspaceSlug);

  if (workspace === undefined) {
    return { reason: "not-found" };
  }

  const members = store.workspaceMembers;

  const record = members.find(
    (member) => member.workspaceId === workspace.id && member.id === memberId
  );

  if (record === undefined) {
    return { reason: "not-found" };
  }

  const owners = members.filter(
    (member) => member.workspaceId === workspace.id && member.role === "owner"
  );

  if (record.role === "owner" && role !== "owner" && owners.length === 1) {
    return { reason: "last-owner" };
  }

  const updated: WorkspaceMemberRecord = { ...record, role };

  store.workspaceMembers = members.map((member) =>
    member.id === record.id ? updated : member
  );

  const member = memberOf(updated);

  if (member === undefined) {
    throw new Error("A workspace member lost its user.");
  }

  return { member };
};
