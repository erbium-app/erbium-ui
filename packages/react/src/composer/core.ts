/* oxlint-disable anti-slop/no-runtime-typeof -- this module parses upload results and stored drafts, the boundary where host values enter. */
import type { FileRef, Prompt } from "@erbium/core/session";
import type { JSONContent } from "@tiptap/core";

import type { EditorReference } from "#editor/reference/core";
import type { EditorReferenceProjection } from "#editor/reference/projection";

interface ComposerMessage<
  Data = undefined,
  Result = unknown,
> extends EditorReferenceProjection {
  readonly markdown: string;
  readonly text: string;
  /**
   * Every resource the draft references, once each, in reading order. An upload carries its
   * handler's result; a host reference has `null`, as the host already holds it.
   */
  readonly attachments: readonly (EditorReference & {
    result: Result | null;
  })[];
  readonly scopeKey: string;
  readonly revision: number;
  readonly document: JSONContent;
  readonly data: Data;
}

type ComposerReceipt =
  | { kind: "accepted"; operationId: string }
  /** The reader took it back before the host had it: the draft stays, and nothing went wrong. */
  | { kind: "canceled"; operationId: string }
  | { kind: "rejected"; operationId: string; reason: string }
  | { kind: "uncertain"; operationId: string };

type ComposerSubmission =
  | Exclude<ComposerReceipt, { kind: "accepted" | "canceled" }>
  | { kind: "idle" }
  | { kind: "submitting"; operationId: string };

interface ComposerRequest<Data, Intent, Result = unknown> {
  operationId: string;
  snapshot: ComposerMessage<Data, Result>;
  intent: Intent;
  signal: AbortSignal;
}

const canSubmit = (submission: ComposerSubmission) =>
  submission.kind === "idle" || submission.kind === "rejected";

/** One instance per mounted draft. An uncertain transfer stays locked until reconciled. */
const createComposerDelivery = () => {
  let state: ComposerSubmission = { kind: "idle" };
  const listeners = new Set<() => void>();

  let pending: { controller: AbortController; accept: () => void } | null =
    null;

  const publish = (next: ComposerSubmission) => {
    state = next;

    for (const listener of listeners) {
      listener();
    }
  };

  const reconcile = (receipt: ComposerReceipt) => {
    if (
      !pending ||
      state.kind === "idle" ||
      state.operationId !== receipt.operationId
    ) {
      return;
    }

    if (receipt.kind === "uncertain") {
      publish(receipt);

      return;
    }

    const { accept } = pending;
    pending = null;

    if (receipt.kind === "accepted") {
      publish({ kind: "idle" });
      accept();
    } else if (receipt.kind === "canceled") {
      publish({ kind: "idle" });
    } else {
      publish(receipt);
    }
  };

  return {
    reconcile,
    reject(operationId: string, reason: string) {
      if (canSubmit(state)) {
        publish({ operationId, reason, kind: "rejected" });
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    async submit<Data, Intent, Result>(
      request: Omit<ComposerRequest<Data, Intent, Result>, "signal">,
      send: (
        value: ComposerRequest<Data, Intent, Result>
      ) => ComposerReceipt | Promise<ComposerReceipt>,
      accept: () => void
    ) {
      if (!canSubmit(state)) {
        return;
      }

      const { operationId } = request;
      const controller = new AbortController();
      pending = { controller, accept };
      publish({ kind: "submitting", operationId });
      let receipt: ComposerReceipt;

      try {
        receipt = await send({ ...request, signal: controller.signal });
      } catch {
        receipt = { kind: "uncertain", operationId };
      }

      if (pending?.controller === controller) {
        reconcile(
          receipt.operationId === operationId
            ? receipt
            : { kind: "uncertain", operationId }
        );
      }
    },
    dispose: () => {
      pending?.controller.abort();
      pending = null;
      state = { kind: "idle" };
    },
  };
};

// A simple sender rejects only when it is safe to retry. Uncertain transports use receipts.
const acceptSubmission =
  <Data, Intent, Result>(
    send: (
      message: ComposerMessage<Data, Result>,
      details: { intent: Intent }
    ) => void | Promise<void>
  ) =>
  async ({
    snapshot,
    operationId,
    intent,
  }: ComposerRequest<Data, Intent, Result>): Promise<ComposerReceipt> => {
    try {
      await send(snapshot, { intent });

      return { operationId, kind: "accepted" };
    } catch (error) {
      return {
        operationId,
        kind: "rejected",
        reason: error instanceof Error ? error.message : "Send failed.",
      };
    }
  };

/** Raise when a stored document would no longer read correctly. */
const COMPOSER_DRAFT_VERSION = 1;

/** An unsent draft as it can be stored: the editor JSON and the version of its format. */
interface ComposerDraft {
  readonly version: typeof COMPOSER_DRAFT_VERSION;
  readonly document: JSONContent;
}

const createComposerDraft = (document: JSONContent): ComposerDraft => ({
  version: COMPOSER_DRAFT_VERSION,
  document,
});

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Reads a stored draft. Returns `null` for anything else, including a draft of another
 * version, so stale storage is ignored rather than restored.
 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- this parses stored drafts, the boundary where they enter.
const readComposerDraft = (value: unknown): ComposerDraft | null => {
  if (!isObject(value)) {
    return null;
  }

  const version: unknown = Object.getOwnPropertyDescriptor(
    value,
    "version"
  )?.value;

  const document: unknown = Object.getOwnPropertyDescriptor(
    value,
    "document"
  )?.value;

  if (
    version !== COMPOSER_DRAFT_VERSION ||
    !isObject(document) ||
    Object.getOwnPropertyDescriptor(document, "type")?.value !== "doc"
  ) {
    return null;
  }

  // SAFETY: an object whose type is "doc". The editor schema checks the rest before restoring.
  return createComposerDraft(document);
};

type ComposerFile = FileRef;

type ComposerFileSource = FileRef;

type ComposerPrompt = Prompt;

const isImage = (value: unknown): value is FileRef => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (!("fileId" in value) || typeof value.fileId !== "string") {
    return false;
  }

  if (!("bytes" in value) || typeof value.bytes !== "number") {
    return false;
  }

  if (
    !Number.isSafeInteger(value.bytes) ||
    value.bytes < 0 ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,159}$/u.test(value.fileId)
  ) {
    return false;
  }

  return (
    "mediaType" in value &&
    typeof value.mediaType === "string" &&
    value.mediaType.length <= 512 &&
    value.mediaType.startsWith("image/")
  );
};

interface UriSource {
  uri: string;
  description?: string;
}

type EditorMessage<Result> = Pick<
  ComposerMessage<unknown, Result>,
  "markdown" | "attachments"
>;

interface LocalPrompt {
  text: string;
  files?: readonly UriSource[];
}

function composerPrompt<Result>(message: EditorMessage<Result>): ComposerPrompt;
function composerPrompt<Result>(
  message: EditorMessage<Result>,
  localSource: (
    attachment: EditorMessage<Result>["attachments"][number]
  ) => UriSource | null
): LocalPrompt;
function composerPrompt<Result>(
  message: Pick<ComposerMessage<unknown, Result>, "markdown" | "attachments">,
  localSource?: (
    attachment: ComposerMessage<unknown, Result>["attachments"][number]
  ) => UriSource | null
): ComposerPrompt | LocalPrompt {
  const text = message.markdown;

  // Custom URI uploads belong to the legacy local editor only.
  if (localSource) {
    const files = message.attachments.flatMap((attachment) => {
      const source = localSource(attachment);

      return source ? [{ name: attachment.label, ...source }] : [];
    });

    return files.length ? { text, files } : { text };
  }

  const images: FileRef[] = [];

  for (const { result } of message.attachments) {
    if (!isImage(result)) {
      throw new Error("Upload an image before sending.");
    }

    images.push({
      fileId: result.fileId,
      bytes: result.bytes,
      mediaType: result.mediaType,
    });
  }

  if (images.length > 16 || text.length > 32_768) {
    throw new Error("Prompt exceeds session limits.");
  }

  return images.length ? { text, images } : { text };
}

/**
 * Reads a file as a local `data:` URI, for an upload handler without storage of its own. It
 * travels with each request, so keep files small, or upload to storage and return a `file:` URL.
 */
const fileDataUri = async (file: File): Promise<string> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";

  // In slices, so a large file never exceeds the argument limit of fromCharCode.
  for (let index = 0; index < bytes.length; index += 0x80_00) {
    binary += String.fromCodePoint(...bytes.subarray(index, index + 0x80_00));
  }

  return `data:${file.type || "application/octet-stream"};base64,${btoa(binary)}`;
};

export {
  composerPrompt,
  fileDataUri,
  canSubmit,
  createComposerDelivery,
  acceptSubmission,
  createComposerDraft,
  readComposerDraft,
  COMPOSER_DRAFT_VERSION,
};

export type {
  ComposerDraft,
  ComposerFile,
  ComposerFileSource,
  ComposerPrompt,
  ComposerMessage,
  ComposerRequest,
  ComposerReceipt,
  ComposerSubmission,
};
