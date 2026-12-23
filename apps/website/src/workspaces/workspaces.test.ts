import { HttpRouter } from "effect/http";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import { Chat } from "@/chat/schema";
import { createChat } from "@/chat/store.server";
import { websiteApi } from "@/http/website";

import {
  AccountSchema,
  WorkspaceMemberSchema,
  WorkspaceWithOrganizationSchema,
} from "./schema";

const { handler } = HttpRouter.toWebHandler(websiteApi, {
  disableLogger: true,
});

const get = async (path: string) =>
  await handler(new Request(`http://site.test${path}`));

const send = async (
  path: string,
  body: Record<string, string>,
  method: "PATCH" | "POST"
) =>
  await handler(
    new Request(`http://site.test${path}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json" },
      method,
    })
  );

const decodeAccount = Schema.decodeUnknownSync(AccountSchema);

const decodeWorkspace = Schema.decodeUnknownSync(
  WorkspaceWithOrganizationSchema
);

const decodeMember = Schema.decodeUnknownSync(WorkspaceMemberSchema);

const decodeMembers = Schema.decodeUnknownSync(
  Schema.Array(WorkspaceMemberSchema)
);

const decodeChats = Schema.decodeUnknownSync(Schema.Array(Chat));

const createWorkspace = async (id: string) => {
  const response = await send(
    "/api/workspaces",
    { name: `Nova ${id}`, organizationId: "org-northwind" },
    "POST"
  );

  expect(response.status).toBe(200);

  return decodeWorkspace(await response.json());
};

describe("workspaces API", () => {
  it("lists the session user's workspaces under their organizations", async () => {
    const response = await get("/api/account");

    expect(response.status).toBe(200);

    const account = decodeAccount(await response.json());

    expect(account.user.email).toBe("ada@erbium.app");
    expect(account.workspaces.map((workspace) => workspace.slug)).toContain(
      "atlas"
    );

    const atlas = account.workspaces.find(
      (workspace) => workspace.slug === "atlas"
    );

    expect(atlas?.organization.name).toBe("Erbium Labs");
  });

  it("creates a workspace and renames its URL, rejecting a taken slug", async () => {
    const id = crypto.randomUUID();
    const created = await createWorkspace(id);

    expect(created).toMatchObject({
      name: `Nova ${id}`,
      organization: { id: "org-northwind" },
    });

    const updatedResponse = await send(
      `/api/workspaces/${created.slug}`,
      { name: "Nova Renamed", slug: `nova-${id}` },
      "PATCH"
    );

    expect(updatedResponse.status).toBe(200);

    const updated = decodeWorkspace(await updatedResponse.json());

    expect(updated).toMatchObject({
      name: "Nova Renamed",
      slug: `nova-${id}`,
    });

    const takenResponse = await send(
      `/api/workspaces/${updated.slug}`,
      { name: "Nova", slug: "atlas" },
      "PATCH"
    );

    expect(takenResponse.status).toBe(400);
  });

  it("invites a member and keeps the last owner", async () => {
    const id = crypto.randomUUID();
    const created = await createWorkspace(id);
    const email = `person-${id}@example.com`;

    const invitedResponse = await send(
      `/api/workspaces/${created.slug}/members`,
      { email, role: "admin" },
      "POST"
    );

    const invited = decodeMember(await invitedResponse.json());

    expect(invited).toMatchObject({ email, role: "admin" });

    const membersResponse = await get(
      `/api/workspaces/${created.slug}/members`
    );

    const members = decodeMembers(await membersResponse.json());

    expect(members.map((member) => member.role)).toStrictEqual([
      "owner",
      "admin",
    ]);

    const owner = members.find((member) => member.role === "owner");

    if (owner === undefined) {
      throw new Error("The workspace has no owner.");
    }

    const demoteResponse = await send(
      `/api/workspaces/${created.slug}/members/${owner.id}`,
      { role: "member" },
      "PATCH"
    );

    expect(demoteResponse.status).toBe(400);
  });

  it("lists chats only in the workspace that owns them", async () => {
    const id = crypto.randomUUID();
    createChat(id, "ws-atlas");

    const atlasResponse = await get("/api/workspaces/atlas/chats");
    const beaconResponse = await get("/api/workspaces/beacon/chats");
    const atlas = decodeChats(await atlasResponse.json());
    const beacon = decodeChats(await beaconResponse.json());

    expect(atlas.map((chat) => chat.id)).toContain(id);
    expect(beacon.map((chat) => chat.id)).not.toContain(id);
  });
});
