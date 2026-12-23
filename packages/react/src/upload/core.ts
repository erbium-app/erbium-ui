import { createRandomId as createUploadId } from "#internal/random-id";
import {
  mayBeText,
  readTextPreview,
  TEXT_PREVIEW_BYTES,
} from "#internal/text-preview";

/**
 * Where an upload is. `processing` means every byte was sent and the host has not confirmed it
 * yet, such as while a server verifies the stored object.
 */
type UploadStatus =
  | "queued"
  | "uploading"
  | "processing"
  | "done"
  | "error"
  | "canceled";

/** One file's upload. Each change produces a new object, so it can be compared by identity. */
interface Upload<Result = unknown> {
  readonly id: string;
  readonly file: File;
  readonly status: UploadStatus;
  /** Bytes sent in the current attempt. */
  readonly loaded: number;
  /** Bytes to send: the file size unless the host reports otherwise. */
  readonly total: number;
  /** What the host returned, once `done`. */
  readonly result: Result | null;
  /** Why the last attempt failed, once `error`. A thrown non-error is its `cause`. */
  readonly error: Error | null;
  /** Counts the times the file was sent, starting at 1 with the first attempt. */
  readonly attempt: number;
}

interface UploadContext {
  id: string;
  attempt: number;
  /** Aborted when the upload is canceled or removed. Pass it to the request. */
  signal: AbortSignal;
  /** Reports bytes sent. Calls after the attempt ends are ignored. */
  onProgress: (loaded: number, total?: number) => void;
}

/**
 * Sends one file and resolves with whatever identifies it on the host, such as a verified
 * storage key. Resolve only once the host has accepted the file.
 */
type UploadHandler<Result> = (
  file: File,
  context: UploadContext
) => Promise<Result>;

interface UploadStoreOptions<Result> {
  upload: UploadHandler<Result>;
  /** How many files upload at once. Defaults to 3. */
  concurrency?: number;
}

interface UploadStore<Result = unknown> {
  /** Queues files and returns their new ids, in order. */
  add: (files: readonly File[]) => string[];
  /** Holds a file the host already has under a known id, as done with its result. */
  // oxlint-disable-next-line typescript/method-signature-style -- compared bivariantly, so a store of one result still fits where any store does.
  adopt(id: string, file: File, result: Result): void;
  /** Sends a failed or canceled upload again as a new attempt. */
  retry: (id: string) => void;
  /** Stops a queued or running upload. The file stays, so it can be retried. */
  cancel: (id: string) => void;
  /** Stops an upload, forgets it and releases its preview. */
  remove: (id: string) => void;
  /** Removes every upload. The store stays usable. */
  clear: () => void;
  get: (id: string) => Upload<Result> | undefined;
  /** Every id in the order added. The array changes only when uploads are added or removed. */
  ids: () => readonly string[];
  /** A local object URL for the file, created on first use and revoked on removal. */
  previewUrl: (id: string) => string | null;
  /**
   * The start of a text file, for a quick look. The first call reads it and listeners hear when
   * it is there; until then, and for a file that is not text, it is `null`.
   */
  previewText: (id: string) => string | null;
  subscribe: (listener: () => void) => () => void;
}

const ACTIVE = new Set<UploadStatus>(["uploading", "processing"]);

/**
 * Keeps the state of file uploads outside any component or editor: queueing, progress,
 * cancellation, retries and previews. Subscribe to one upload to follow its progress without
 * re-rendering the rest. A result from an attempt that was canceled or replaced is ignored.
 */
const createUploadStore = <Result = unknown>({
  upload,
  concurrency = 3,
}: UploadStoreOptions<Result>): UploadStore<Result> => {
  const uploads = new Map<string, Upload<Result>>();
  const controllers = new Map<string, AbortController>();
  const previews = new Map<string, string>();
  const texts = new Map<string, string | null>();
  const listeners = new Set<() => void>();
  let order: readonly string[] = [];

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const set = (id: string, patch: Partial<Upload<Result>>) => {
    const current = uploads.get(id);

    if (current) {
      uploads.set(id, { ...current, ...patch });
    }
  };

  const running = () =>
    [...uploads.values()].filter((item) => ACTIVE.has(item.status)).length;

  const start = (id: string) => {
    const current = uploads.get(id);

    if (!current) {
      return;
    }

    const attempt = current.attempt + 1;
    const controller = new AbortController();
    controllers.set(id, controller);
    set(id, {
      attempt,
      error: null,
      loaded: 0,
      status: "uploading",
      total: current.file.size,
    });

    const isCurrent = () =>
      !controller.signal.aborted && controllers.get(id) === controller;

    const settle = (patch: Partial<Upload<Result>>) => {
      if (!isCurrent()) {
        return;
      }

      controllers.delete(id);
      set(id, patch);
      pump();
      emit();
    };

    const onProgress = (loaded: number, total?: number) => {
      const item = uploads.get(id);

      if (!isCurrent() || !item) {
        return;
      }

      const size = total ?? item.total;
      const sent = Math.min(Math.max(0, loaded), size);

      set(id, {
        loaded: sent,
        status: sent >= size ? "processing" : "uploading",
        total: size,
      });
      emit();
    };

    const send = async () => {
      try {
        const result = await upload(current.file, {
          attempt,
          id,
          onProgress,
          signal: controller.signal,
        });

        settle({
          loaded: uploads.get(id)?.total ?? current.file.size,
          status: "done",
          result,
        });
      } catch (error) {
        settle({
          error:
            error instanceof Error
              ? error
              : new Error("The upload failed.", { cause: error }),
          status: "error",
        });
      }
    };

    // `send` settles every outcome itself, so nothing is left to await.
    void send();
  };

  // Starts queued uploads in order while there is capacity. Capacity is counted again before each
  // start, because a handler that throws synchronously settles inside `start` and pumps again.
  const pump = () => {
    const limit = Math.max(1, concurrency);

    for (const id of order) {
      if (running() >= limit) {
        return;
      }

      if (uploads.get(id)?.status === "queued") {
        start(id);
      }
    }
  };

  const abort = (id: string) => {
    controllers.get(id)?.abort();
    controllers.delete(id);
  };

  const readText = async (id: string, file: File) => {
    try {
      // One byte more tells whether the preview is cut.
      const bytes = await file.slice(0, TEXT_PREVIEW_BYTES + 1).arrayBuffer();
      const text = readTextPreview(file.type, new Uint8Array(bytes));

      if (text !== null && uploads.get(id)?.file === file) {
        texts.set(id, text);
        emit();
      }
    } catch {
      // A file that can no longer be read has no quick look. Its upload reports the failure.
    }
  };

  const store: UploadStore<Result> = {
    add(files) {
      const ids = files.map((file) => {
        const id = createUploadId();
        uploads.set(id, {
          attempt: 0,
          error: null,
          loaded: 0,
          result: null,
          status: "queued",
          total: file.size,
          file,
          id,
        });

        return id;
      });

      if (ids.length > 0) {
        order = [...order, ...ids];
        pump();
        emit();
      }

      return ids;
    },
    adopt(id, file, result) {
      if (uploads.has(id)) {
        return;
      }

      uploads.set(id, {
        attempt: 0,
        error: null,
        loaded: file.size,
        status: "done",
        total: file.size,
        file,
        id,
        result,
      });
      order = [...order, id];
      emit();
    },
    cancel(id) {
      const item = uploads.get(id);

      if (!item || !(item.status === "queued" || ACTIVE.has(item.status))) {
        return;
      }

      abort(id);
      set(id, { status: "canceled" });
      pump();
      emit();
    },
    clear() {
      for (const id of order) {
        abort(id);
      }

      for (const url of previews.values()) {
        URL.revokeObjectURL(url);
      }

      uploads.clear();
      previews.clear();
      texts.clear();

      if (order.length > 0) {
        order = [];
        emit();
      }
    },
    get: (id) => uploads.get(id),
    ids: () => order,
    previewText(id) {
      const file = uploads.get(id)?.file;

      if (file && !texts.has(id)) {
        texts.set(id, null);

        if (mayBeText(file.type)) {
          void readText(id, file);
        }
      }

      return texts.get(id) ?? null;
    },
    previewUrl(id) {
      const item = uploads.get(id);

      if (!item) {
        return null;
      }

      const cached = previews.get(id);

      if (cached !== undefined) {
        return cached;
      }

      // oxlint-disable-next-line react-doctor/no-create-object-url-without-revoke -- the store owns the URL and revokes it in `remove` and `clear`.
      const url = URL.createObjectURL(item.file);

      previews.set(id, url);

      return url;
    },
    remove(id) {
      if (!uploads.has(id)) {
        return;
      }

      abort(id);
      uploads.delete(id);
      texts.delete(id);

      const url = previews.get(id);

      if (url !== undefined) {
        URL.revokeObjectURL(url);
        previews.delete(id);
      }

      order = order.filter((item) => item !== id);
      pump();
      emit();
    },
    retry(id) {
      const item = uploads.get(id);

      if (!item || !(item.status === "error" || item.status === "canceled")) {
        return;
      }

      set(id, { error: null, loaded: 0, status: "queued" });
      pump();
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };

  return store;
};

export { createRandomId as createUploadId } from "#internal/random-id";

export { createUploadStore };

export type {
  Upload,
  UploadContext,
  UploadHandler,
  UploadStatus,
  UploadStore,
  UploadStoreOptions,
};
