import type { JSONContent } from "@tiptap/core";

interface ComposerSnapshot<Data> {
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

interface ComposerRequest<Data, Intent> {
  operationId: string;
  snapshot: ComposerSnapshot<Data>;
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
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    async submit<Data, Intent>(
      request: Omit<ComposerRequest<Data, Intent>, "signal">,
      send: (
        value: ComposerRequest<Data, Intent>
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

export { canSubmit, createComposerDelivery };

export type {
  ComposerSnapshot,
  ComposerRequest,
  ComposerReceipt,
  ComposerSubmission,
};
