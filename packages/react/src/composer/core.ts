import type { JSONContent } from "@tiptap/core";

import type { EditorReference } from "#editor/reference/core";
import type { EditorReferenceProjection } from "#editor/reference/projection";

interface ComposerMessage<
  Data = undefined,
  Result = unknown,
> extends EditorReferenceProjection {
  readonly markdown: string;
  readonly text: string;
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
  | { kind: "rejected"; operationId: string; reason: string }
  | { kind: "uncertain"; operationId: string };

type ComposerSubmission =
  | Exclude<ComposerReceipt, { kind: "accepted" }>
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
  <Data, Result>(
    send: (message: ComposerMessage<Data, Result>) => void | Promise<void>
  ) =>
  async ({
    snapshot,
    operationId,
  }: ComposerRequest<Data, unknown, Result>): Promise<ComposerReceipt> => {
    try {
      await send(snapshot);

      return { operationId, kind: "accepted" };
    } catch (error) {
      return {
        operationId,
        kind: "rejected",
        reason: error instanceof Error ? error.message : "Send failed.",
      };
    }
  };

export { canSubmit, createComposerDelivery, acceptSubmission };

export type {
  ComposerMessage,
  ComposerRequest,
  ComposerReceipt,
  ComposerSubmission,
};
