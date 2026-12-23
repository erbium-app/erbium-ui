import { setTimeout as nextTask } from "node:timers/promises";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { createUploadStore } from "./core";
import type { UploadContext, UploadStore } from "./core";

const file = (name: string, size = 100) =>
  new File([new Uint8Array(size)], name, { type: "image/png" });

interface Call {
  file: File;
  context: UploadContext;
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
}

/** An upload handler that the test settles by hand, one call per attempt. */
const manualUploads = () => {
  const calls: Call[] = [];

  const upload = async (sent: File, context: UploadContext) =>
    // oxlint-disable-next-line promise/avoid-new -- the test settles each attempt by hand; ES2023 has no Promise.withResolvers.
    await new Promise<string>((resolve, reject) => {
      calls.push({ file: sent, context, reject, resolve });
    });

  const call = (index: number) => {
    const found = calls[index];

    if (!found) {
      throw new Error(`No upload attempt ${index}.`);
    }

    return found;
  };

  return { call, calls, upload };
};

const only = (ids: string[]) => {
  const [id] = ids;

  if (id === undefined) {
    throw new Error("Nothing was added.");
  }

  return id;
};

const statusOf = (store: UploadStore<string>, id: string) =>
  store.get(id)?.status;

describe(createUploadStore, () => {
  const createObjectURL = vi.fn<typeof URL.createObjectURL>(
    () => "blob:preview"
  );

  const revokeObjectURL = vi.fn<typeof URL.revokeObjectURL>();

  beforeEach(() => {
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("ignores late progress from a completed attempt", async () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const id = only(store.add([file("a")]));
    call(0).resolve("ready");
    await nextTask();
    call(0).context.onProgress(1);

    expect(statusOf(store, id)).toBe("done");
  });

  it("runs uploads in order within the concurrency limit", async () => {
    const { call, calls, upload } = manualUploads();
    const store = createUploadStore({ concurrency: 2, upload });

    const [first = "", , third = ""] = store.add([
      file("a"),
      file("b"),
      file("c"),
    ]);

    expect(calls.map((sent) => sent.file.name)).toStrictEqual(["a", "b"]);
    expect(statusOf(store, third)).toBe("queued");

    call(0).resolve("key-a");
    await nextTask();

    expect(store.get(first)).toMatchObject({ result: "key-a", status: "done" });
    expect(calls.map((sent) => sent.file.name)).toStrictEqual(["a", "b", "c"]);
  });

  it("reports progress, then processing until the host confirms", () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const id = only(store.add([file("a", 200)]));
    const listener = vi.fn<() => void>();

    store.subscribe(listener);
    call(0).context.onProgress(50);

    expect(store.get(id)).toMatchObject({
      loaded: 50,
      status: "uploading",
      total: 200,
    });

    call(0).context.onProgress(200);

    expect(statusOf(store, id)).toBe("processing");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("ignores progress and results from a canceled attempt", async () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const id = only(store.add([file("a")]));

    store.cancel(id);

    expect(call(0).context.signal.aborted).toBeTruthy();

    call(0).context.onProgress(50);
    call(0).resolve("late");
    await nextTask();

    expect(store.get(id)).toMatchObject({
      loaded: 0,
      result: null,
      status: "canceled",
    });
  });

  it("sends a canceled upload again as a new attempt", async () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const id = only(store.add([file("a")]));

    store.cancel(id);
    store.retry(id);

    expect(store.get(id)).toMatchObject({ attempt: 2, status: "uploading" });

    call(1).resolve("fresh");
    await nextTask();

    expect(store.get(id)).toMatchObject({ result: "fresh", status: "done" });
  });

  it("adopts a file the host already has without sending it", () => {
    const { calls, upload } = manualUploads();
    const store = createUploadStore({ upload });

    store.adopt("known", file("a"), "remote");
    store.adopt("known", file("b"), "other");

    expect(calls).toHaveLength(0);
    expect(store.ids()).toStrictEqual(["known"]);
    expect(store.get("known")).toMatchObject({
      result: "remote",
      status: "done",
    });
  });

  it("keeps a failure for a retry", async () => {
    const { call, calls, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const id = only(store.add([file("a")]));

    call(0).reject(new Error("offline"));
    await nextTask();

    expect(store.get(id)?.error?.message).toBe("offline");

    store.retry(id);

    expect(calls).toHaveLength(2);
  });

  it("treats a handler that throws at once as a failed attempt", async () => {
    const store = createUploadStore({
      upload: () => {
        throw new Error("bad");
      },
    });

    const id = only(store.add([file("a")]));

    await nextTask();

    expect(store.get(id)?.status).toBe("error");
  });

  it("stays within the concurrency limit when a handler throws at once", () => {
    const { upload } = manualUploads();

    const store = createUploadStore({
      concurrency: 2,
      // oxlint-disable-next-line typescript/promise-function-async -- the throw must happen before a promise exists, which `async` would prevent.
      upload: (sent: File, context: UploadContext) => {
        if (sent.name === "a") {
          throw new Error("bad");
        }

        return upload(sent, context);
      },
    });

    const ids = store.add([file("a"), file("b"), file("c"), file("d")]);

    expect(ids.map((id) => statusOf(store, id))).toStrictEqual([
      "error",
      "uploading",
      "uploading",
      "queued",
    ]);
  });

  it("creates one preview per upload and revokes it on removal", () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });
    const [first = "", second = ""] = store.add([file("a"), file("b")]);

    expect([store.previewUrl(first), store.previewUrl(first)]).toStrictEqual([
      "blob:preview",
      "blob:preview",
    ]);
    expect(createObjectURL).toHaveBeenCalledOnce();

    store.remove(first);

    expect(call(0).context.signal.aborted).toBeTruthy();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    expect(store.ids()).toStrictEqual([second]);
  });

  it("reads the start of a text file once and tells listeners when it is there", async () => {
    const store = createUploadStore({ upload: manualUploads().upload });

    const [note = "", data = "", photo = ""] = store.add([
      new File(["# Plan\n"], "plan.md"),
      new File(["a\0b"], "data.bin"),
      new File(["text"], "photo.png", { type: "image/png" }),
    ]);

    const heard = vi.fn<() => void>();
    store.subscribe(heard);

    expect(
      [note, data, photo].map((id) => store.previewText(id))
    ).toStrictEqual([null, null, null]);

    await vi.waitFor(() => {
      expect(store.previewText(note)).toBe("# Plan\n");
    });

    expect(heard).toHaveBeenCalledOnce();
    expect([store.previewText(data), store.previewText(photo)]).toStrictEqual([
      null,
      null,
    ]);

    store.remove(note);

    expect(store.previewText(note)).toBeNull();
  });

  it("changes the id list only when uploads are added or removed", () => {
    const { call, upload } = manualUploads();
    const store = createUploadStore({ upload });

    store.add([file("a"), file("b")]);

    const ids = store.ids();

    call(0).context.onProgress(10);

    expect(store.ids()).toBe(ids);

    store.clear();

    expect(call(1).context.signal.aborted).toBeTruthy();
    expect(store.ids()).toStrictEqual([]);
  });
});
