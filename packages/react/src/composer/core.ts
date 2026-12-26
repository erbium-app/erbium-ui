/* oxlint-disable anti-slop/no-runtime-typeof -- this module parses upload results and stored drafts, the boundary where host values enter. */
import type { SessionPromptInput } from "@opencode/client";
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

/** One file of an OpenCode prompt, as `sessions.prompt` takes it in `files`. */
type ComposerFile = NonNullable<SessionPromptInput["files"]>[number];

/**
 * What an upload handler may return for a file: an OpenCode file URI (`data:`, `file:` or a
 * media ref), a prepared `file` entry, or inline bytes as `fileDataUri` and older uploads return.
 */
type ComposerFileSource =
  | string
  | ComposerFile
  | { type: "data"; value: string; mimeType: string }
  | { type: "url"; value: string; mimeType?: string };

/** An OpenCode `sessions.prompt` input without its session id, ready to pass as it is. */
type ComposerPrompt = Pick<
  SessionPromptInput,
  "agents" | "files" | "metadata" | "skills" | "text"
>;

type ComposerAttachment<Result> = ComposerMessage<
  unknown,
  Result
>["attachments"][number];

// The string a field's descriptor holds, read without running getters.
const textOf = (field: PropertyDescriptor | undefined) => {
  const found: unknown = field?.value;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- this parses an upload's result, the boundary where the host's value enters.
  return typeof found === "string" ? found : null;
};

const uriFrom = (value: ComposerFileSource): ComposerFile | null => {
  if (typeof value === "string") {
    return { uri: value };
  }

  if ("uri" in value) {
    return value;
  }

  if (value.type === "data") {
    const mimeType = value.mimeType || "application/octet-stream";

    return { uri: `data:${mimeType};base64,${value.value}` };
  }

  if (value.type === "url") {
    return { uri: value.value };
  }

  return null;
};

/**
 * The message as OpenCode's prompt input, ready for `sessions.prompt({ sessionID, ...prompt })`:
 * its Markdown as `text`, then one `files` entry per attachment that has a source, named by the
 * attachment's label. By default an upload whose result is a URI string, a `{ uri }` entry, or the
 * inline bytes `fileDataUri` returns becomes a file; pass `source` to map other results and host
 * references, returning `null` to leave one out.
 */
const composerPrompt = <Result>(
  message: Pick<ComposerMessage<unknown, Result>, "markdown" | "attachments">,
  source: (
    attachment: ComposerAttachment<Result>
  ) => ComposerFileSource | null = ({ result }) =>
    isFileSource(result) ? result : null
): ComposerPrompt => {
  const files: ComposerFile[] = [];

  for (const attachment of message.attachments) {
    const found = source(attachment);

    if (found === null) {
      continue;
    }

    const file = uriFrom(found);

    if (file !== null) {
      files.push({
        name: attachment.label,
        ...file,
      });
    }
  }

  return files.length > 0
    ? { text: message.markdown, files }
    : { text: message.markdown };
};

/** Whether an upload's result is a source `composerPrompt` can turn into a file. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- an upload's result is whatever the host's handler returned.
// oxlint-disable-next-line anti-slop/no-object-parameters -- inspects an upload result's own fields at the boundary.
const hasStringField = (value: object, field: string) =>
  textOf(Object.getOwnPropertyDescriptor(value, field)) !== null;

const isFileSource = (value: unknown): value is ComposerFileSource => {
  if (typeof value === "string") {
    return true;
  }

  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (hasStringField(value, "uri")) {
    return true;
  }

  const type = textOf(Object.getOwnPropertyDescriptor(value, "type"));

  if (type === "data") {
    return hasStringField(value, "value") && hasStringField(value, "mimeType");
  }

  return type === "url" && hasStringField(value, "value");
};

/**
 * Reads a file as an OpenCode `data:` URI, for an upload handler without storage of its own. It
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
