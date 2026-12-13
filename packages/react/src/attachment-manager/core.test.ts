import { setTimeout as nextTask } from "node:timers/promises";

import { describe, expect, it } from "vite-plus/test";

import { createAttachmentManager } from "./core";
import type { AttachmentReference } from "./core";

const file = (name: string, type = "image/png") =>
  new File(["x"], name, { lastModified: 1, type });

/** Uploads that finish when the test says so. */
const manual = () => {
  const pending = new Map<string, (value: string) => void>();

  return {
    finish: (id: string) => pending.get(id)?.(`key-${id}`),
    upload: async (_file: File, { id }: { id: string }) =>
      // oxlint-disable-next-line promise/avoid-new -- the test finishes each upload by hand; ES2023 has no Promise.withResolvers.
      await new Promise<string>((resolve) => {
        pending.set(id, resolve);
      }),
  };
};

const first = (references: readonly AttachmentReference[]) => {
  const [reference] = references;

  if (!reference) {
    throw new Error("Nothing was attached.");
  }

  return reference;
};

describe(createAttachmentManager, () => {
  it("attaches files as scoped references", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft-1", upload });

    const { added } = manager.add([
      file("photo.png"),
      file("notes.txt", "text/plain"),
    ]);

    expect(
      added.map(({ kind, label, scope }) => [kind, label, scope])
    ).toStrictEqual([
      ["image", "photo.png", "draft-1"],
      ["file", "notes.txt", "draft-1"],
    ]);
    expect(manager.attachments()).toStrictEqual(added);
    expect(manager.blockers().map(({ status }) => status)).toStrictEqual([
      "pending",
      "pending",
    ]);
  });

  it("is ready to send once every upload finishes", async () => {
    const { finish, upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });
    const { added } = manager.add([file("a.png"), file("b.png")]);

    for (const reference of added) {
      finish(reference.id);
    }

    await nextTask();

    expect(manager.blockers()).toStrictEqual([]);
    expect(manager.status(first(added))).toBe("ready");
  });

  it("skips identical files", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });

    manager.add([file("a.png")]);

    const again = manager.add([file("a.png"), file("b.png"), file("b.png")]);

    expect(again.added.map(({ label }) => label)).toStrictEqual(["b.png"]);
    expect(again.duplicates).toHaveLength(2);
  });

  it("adds identical files when duplicates are allowed", () => {
    const { upload } = manual();

    const manager = createAttachmentManager({
      duplicates: "allow",
      scope: "draft",
      upload,
    });

    manager.add([file("a.png")]);

    expect(manager.add([file("a.png")]).added).toHaveLength(1);
  });

  it("stops a detached upload and resumes it when the reference returns", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });
    const reference = first(manager.add([file("a.png")]).added);

    manager.remove(reference.id);

    expect(manager.attachments()).toStrictEqual([]);
    expect(manager.uploads.get(reference.id)?.status).toBe("canceled");

    // Undo in an editor brings the reference back.
    manager.sync([reference]);

    expect(manager.uploads.get(reference.id)).toMatchObject({
      attempt: 2,
      status: "uploading",
    });
  });

  it("keeps detached files until released", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });
    const { added } = manager.add([file("a.png"), file("b.png")]);

    manager.sync(added.slice(1));

    expect(manager.uploads.ids()).toHaveLength(2);

    manager.release();

    expect(manager.uploads.ids()).toStrictEqual([added[1]?.id]);
  });

  it("ignores other scopes and marks unknown references missing", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });
    const foreign = { id: "x", kind: "image", label: "x", scope: "chat" };

    const restored = {
      id: "gone",
      kind: "image",
      label: "gone",
      scope: "draft",
    };

    manager.sync([foreign, restored]);

    expect(manager.attachments()).toStrictEqual([restored]);
    expect(manager.status(foreign)).toBe("missing");
    expect(manager.blockers()).toStrictEqual([
      { reference: restored, status: "missing" },
    ]);
  });

  it("keeps the list when a sync changes nothing", () => {
    const { upload } = manual();
    const manager = createAttachmentManager({ scope: "draft", upload });
    const { added } = manager.add([file("a.png")]);
    const list = manager.attachments();

    manager.sync(added.map((reference) => ({ ...reference })));

    expect(manager.attachments()).toBe(list);
  });
});
