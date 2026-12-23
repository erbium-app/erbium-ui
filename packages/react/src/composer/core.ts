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

/** Where a file's bytes are, as TanStack AI and AG-UI name it: inline, at a URL, or a provider's handle. */
type ComposerContentSource =
  | { type: "data"; value: string; mimeType: string }
  | { type: "url"; value: string; mimeType?: string }
  | { type: "file"; value: string; provider?: string; mimeType?: string };

/** A part of a message as TanStack AI's `ContentPart` names it, so it goes to `sendMessage` as it is. */
type ComposerContentPart =
  | { type: "text"; content: string }
  | { type: ComposerModality; id: string; source: ComposerContentSource };

type ComposerAttachment<Result> = ComposerMessage<
  unknown,
  Result
>["attachments"][number];

const modalities = ["image", "audio", "video", "document"] as const;

/** What a file part holds, as TanStack AI's modalities name it. */
type ComposerModality = (typeof modalities)[number];

const sourceTypes = new Set(["data", "url", "file"]);

// The string a field's descriptor holds, read without running getters.
const textOf = (field: PropertyDescriptor | undefined) => {
  const found: unknown = field?.value;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- this parses an upload's result, the boundary where the host's value enters.
  return typeof found === "string" ? found : null;
};

/** Whether an upload's result is already a content source, as `fileContentSource` returns. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- an upload's result is whatever the host's handler returned.
const isContentSource = (value: unknown): value is ComposerContentSource => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const type = textOf(Object.getOwnPropertyDescriptor(value, "type"));

  return (
    type !== null &&
    sourceTypes.has(type) &&
    textOf(Object.getOwnPropertyDescriptor(value, "value")) !== null
  );
};

// The part a file becomes: by its MIME type, then by its reference kind, else a document.
const modality = (
  kind: string,
  mimeType: string | undefined
): ComposerModality => {
  const media = mimeType?.split("/")[0];

  const found = modalities.find(
    (name) => name !== "document" && name === media
  );

  return found ?? (kind === "image" ? "image" : "document");
};

/**
 * The message as TanStack AI content parts, ready for `sendMessage({ content })`: its Markdown as
 * a text part, then one part per attachment that has a source. Each part's `id` is the
 * reference's id. By default an upload whose result is a content source, such as one from
 * `fileContentSource`, becomes a part; pass `source` to map other results and host references,
 * returning `null` to leave one out.
 */
const composerContentParts = <Result>(
  message: Pick<ComposerMessage<unknown, Result>, "markdown" | "attachments">,
  source: (
    attachment: ComposerAttachment<Result>
  ) => ComposerContentSource | null = ({ result }) =>
    isContentSource(result) ? result : null
): ComposerContentPart[] => {
  const parts: ComposerContentPart[] = message.markdown.trim()
    ? [{ type: "text", content: message.markdown }]
    : [];

  for (const attachment of message.attachments) {
    const found = source(attachment);

    if (found) {
      parts.push({
        type: modality(attachment.kind, found.mimeType),
        id: attachment.id,
        source: found,
      });
    }
  }

  return parts;
};

/**
 * Reads a file as an inline content source, for an upload handler without storage of its own. It
 * travels with each request, so keep files small, or upload to storage and return a `url` source.
 */
const fileContentSource = async (
  file: File
): Promise<ComposerContentSource> => {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";

  // In slices, so a large file never exceeds the argument limit of fromCharCode.
  for (let index = 0; index < bytes.length; index += 0x80_00) {
    binary += String.fromCodePoint(...bytes.subarray(index, index + 0x80_00));
  }

  return {
    type: "data",
    value: btoa(binary),
    mimeType: file.type || "application/octet-stream",
  };
};

export {
  composerContentParts,
  fileContentSource,
  canSubmit,
  createComposerDelivery,
  acceptSubmission,
  createComposerDraft,
  readComposerDraft,
  COMPOSER_DRAFT_VERSION,
};

export type {
  ComposerContentPart,
  ComposerContentSource,
  ComposerDraft,
  ComposerMessage,
  ComposerRequest,
  ComposerReceipt,
  ComposerSubmission,
};
