import { createUploadStore } from "#upload/core";
import type {
  Upload,
  UploadHandler,
  UploadStatus,
  UploadStore,
} from "#upload/core";

/**
 * The identity of an attached file. It has the same shape as `EditorReference` from
 * `@erbium-ui/react/editor/reference`, so attachments can live in an editor's document. `scope`
 * is the manager's scope and `id` is the file's upload id.
 */
interface AttachmentReference {
  scope: string;
  id: string;
  kind: string;
  label: string;
}

/**
 * Whether an attachment can be sent: `ready` once uploaded, `pending` while queued or sending,
 * `failed` after an error or cancellation, and `missing` when its file is no longer held, such
 * as after a reload.
 */
type AttachmentStatus = "pending" | "ready" | "failed" | "missing";

interface AttachmentBlocker {
  reference: AttachmentReference;
  status: Exclude<AttachmentStatus, "ready">;
}

interface AttachmentManagerOptions<Result> {
  /** The draft or document the attachments belong to. References from other scopes are ignored. */
  scope: string;
  upload: UploadHandler<Result>;
  /** How many files upload at once. Defaults to 3. */
  concurrency?: number;
  /** The reference kind for a file. Defaults to `"image"` for images and `"file"` otherwise. */
  kind?: (file: File) => string;
  /** `"skip"` ignores a file identical to one attached; `"allow"` attaches it again. */
  duplicates?: "skip" | "allow";
}

interface AttachmentAddResult {
  /** References for the new attachments, in order. */
  added: AttachmentReference[];
  /** Files skipped because an identical file is attached. */
  duplicates: File[];
}

interface AttachmentManager<Result = unknown> {
  /** The uploads behind the attachments. Subscribe to one to follow its progress. */
  readonly uploads: UploadStore<Result>;
  readonly scope: string;
  /** Starts uploading files and attaches them, last in order. */
  add: (files: readonly File[]) => AttachmentAddResult;
  /**
   * Detaches a file and stops its upload. The file is kept, so restoring the reference (for
   * example with Undo) resumes it, until `release()`.
   */
  remove: (id: string) => void;
  /**
   * Replaces the attached list with references owned elsewhere, such as an editor document after
   * Undo. Restored files resume their upload; detached ones stop.
   */
  sync: (references: readonly AttachmentReference[]) => void;
  /** Forgets files that are no longer attached, once nothing can restore them. */
  release: () => void;
  /** Forgets every attachment and upload. */
  clear: () => void;
  /** The attached references in order. The array changes only when the list does. */
  attachments: () => readonly AttachmentReference[];
  status: (
    reference: Pick<AttachmentReference, "scope" | "id">
  ) => AttachmentStatus;
  /** Attached files that cannot be sent yet. Empty when every attachment is ready. */
  blockers: () => AttachmentBlocker[];
  subscribe: (listener: () => void) => () => void;
}

/** `"image"` for images and `"file"` otherwise. */
const defaultAttachmentKind = (file: File) =>
  file.type.startsWith("image/") ? "image" : "file";

const fingerprint = (file: File) =>
  JSON.stringify([file.name, file.size, file.type, file.lastModified]);

const STATUS: Record<UploadStatus, AttachmentStatus> = {
  canceled: "failed",
  done: "ready",
  error: "failed",
  processing: "pending",
  queued: "pending",
  uploading: "pending",
};

const statusOf = (upload: Upload | undefined): AttachmentStatus =>
  upload ? STATUS[upload.status] : "missing";

/**
 * Connects uploads to attachment references. It owns each file while any reference to it can
 * come back: detaching stops the upload, restoring resumes it, and `release()` lets go once
 * the draft is sent or reset.
 */
const createAttachmentManager = <Result = unknown>({
  scope,
  upload,
  concurrency,
  kind = defaultAttachmentKind,
  duplicates = "skip",
}: AttachmentManagerOptions<Result>): AttachmentManager<Result> => {
  const uploads = createUploadStore<Result>({ concurrency, upload });
  const listeners = new Set<() => void>();
  let attached: readonly AttachmentReference[] = [];

  const emit = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const owns = (reference: Pick<AttachmentReference, "scope">) =>
    reference.scope === scope;

  const setAttached = (next: readonly AttachmentReference[]) => {
    const before = new Set(attached.map((item) => item.id));
    const after = new Set(next.map((item) => item.id));

    for (const id of before) {
      if (!after.has(id)) {
        uploads.cancel(id);
      }
    }

    for (const id of after) {
      if (!before.has(id) && uploads.get(id)?.status === "canceled") {
        uploads.retry(id);
      }
    }

    attached = next;
    emit();
  };

  const manager: AttachmentManager<Result> = {
    add(files) {
      const present = new Set(
        attached.flatMap((reference) => {
          const file = uploads.get(reference.id)?.file;

          return file ? [fingerprint(file)] : [];
        })
      );

      const accepted: File[] = [];
      const skipped: File[] = [];

      for (const file of files) {
        const key = fingerprint(file);

        if (duplicates === "skip" && present.has(key)) {
          skipped.push(file);
        } else {
          present.add(key);
          accepted.push(file);
        }
      }

      const ids = uploads.add(accepted);

      const added = ids.map((id, index) => {
        const file = accepted[index];

        return {
          kind: file ? kind(file) : "file",
          label: file?.name ?? id,
          id,
          scope,
        };
      });

      if (added.length > 0) {
        attached = [...attached, ...added];
        emit();
      }

      return { added, duplicates: skipped };
    },
    attachments: () => attached,
    blockers() {
      return attached.flatMap((reference) => {
        const status = statusOf(uploads.get(reference.id));

        return status === "ready" ? [] : [{ reference, status }];
      });
    },
    clear() {
      uploads.clear();

      if (attached.length > 0) {
        attached = [];
        emit();
      }
    },
    release() {
      const keep = new Set(attached.map((reference) => reference.id));

      for (const id of uploads.ids()) {
        if (!keep.has(id)) {
          uploads.remove(id);
        }
      }
    },
    remove(id) {
      if (attached.some((reference) => reference.id === id)) {
        setAttached(attached.filter((reference) => reference.id !== id));
      }
    },
    status: (reference) =>
      owns(reference) ? statusOf(uploads.get(reference.id)) : "missing",
    subscribe(listener) {
      listeners.add(listener);
      const unsubscribe = uploads.subscribe(listener);

      return () => {
        listeners.delete(listener);
        unsubscribe();
      };
    },
    sync(references) {
      const next = references.filter(owns);

      const same =
        next.length === attached.length &&
        next.every((reference, index) => {
          const current = attached[index];

          return (
            current?.id === reference.id && current.label === reference.label
          );
        });

      if (!same) {
        setAttached(next);
      }
    },
    scope,
    uploads,
  };

  return manager;
};

export { createAttachmentManager, defaultAttachmentKind };

export type {
  AttachmentAddResult,
  AttachmentBlocker,
  AttachmentManager,
  AttachmentManagerOptions,
  AttachmentReference,
  AttachmentStatus,
};
