import type * as React from "react";

type ToastCloseReason =
  | "close-press"
  | "swipe"
  | "timeout"
  | "imperative-action";

interface ToastOptions<TData = unknown> {
  /** A button for the toast. A toast with one stays until it is dismissed. */
  actionProps?: { children: React.ReactNode; onPress?: () => void } | undefined;
  data?: TData | undefined;
  description?: React.ReactNode;
  id?: string | undefined;
  onClose?: ((reason: ToastCloseReason) => void) | undefined;
  /** Milliseconds until it closes. `0` keeps it. Without it the provider decides. */
  timeout?: number | undefined;
  title?: React.ReactNode;
  /** What kind of message it is, for its look. */
  type?: string | undefined;
}

interface ToastObject<TData = unknown> extends ToastOptions<TData> {
  id: string;
  /** Rises with each update, so a changed toast starts its time over. */
  revision: number;
}

interface ToastPromiseOptions<TValue> {
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- a promise can reject with anything.
  error: string | ToastOptions | ((error: unknown) => string | ToastOptions);
  loading: string | ToastOptions;
  success: string | ToastOptions | ((value: TValue) => string | ToastOptions);
}

interface ToastManager {
  /** Shows a toast and returns its id. An id already on screen updates that toast. */
  add: (options: ToastOptions) => string;
  close: (id: string, reason?: ToastCloseReason) => void;
  getSnapshot: () => readonly ToastObject[];
  /** Follows a promise: one toast that loads, then succeeds or fails. */
  promise: <TValue>(
    promise: Promise<TValue>,
    options: ToastPromiseOptions<TValue>
  ) => Promise<TValue>;
  subscribe: (listener: () => void) => () => void;
  update: (id: string, options: ToastOptions) => void;
}

const toOptions = (options: string | ToastOptions): ToastOptions =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a bare string is short for a title.
  typeof options === "string" ? { title: options } : options;

/** Holds the toasts. Create one outside React to show toasts from anywhere. */
const createToastManager = (): ToastManager => {
  let toasts: readonly ToastObject[] = [];
  let count = 0;
  const listeners = new Set<() => void>();

  const set = (next: readonly ToastObject[]) => {
    toasts = next;

    for (const listener of listeners) {
      listener();
    }
  };

  const update: ToastManager["update"] = (id, options) => {
    set(
      toasts.map((toast) =>
        toast.id === id
          ? { ...toast, ...options, id, revision: toast.revision + 1 }
          : toast
      )
    );
  };

  const add: ToastManager["add"] = (options) => {
    let { id } = options;

    if (id === undefined) {
      do {
        count += 1;
        id = `toast-${count}`;
      } while (toasts.some((toast) => toast.id === id));
    }

    if (toasts.some((toast) => toast.id === id)) {
      update(id, options);
    } else {
      set([...toasts, { ...options, id, revision: 0 }]);
    }

    return id;
  };

  return {
    close: (id, reason = "imperative-action") => {
      const toast = toasts.find((candidate) => candidate.id === id);

      if (toast !== undefined) {
        set(toasts.filter((candidate) => candidate !== toast));
        toast.onClose?.(reason);
      }
    },
    getSnapshot: () => toasts,
    promise: async (promise, { error, loading, success }) => {
      const id = add({ timeout: 0, type: "loading", ...toOptions(loading) });

      const pending = toasts.find((toast) => toast.id === id);

      // The loading toast stays for good; what replaces it goes back to the provider's time.
      const settle = (type: string, options: string | ToastOptions) => {
        // A caller can replace a pending message by reusing its id.
        if (pending !== undefined && toasts.includes(pending)) {
          update(id, { timeout: undefined, type, ...toOptions(options) });
        }
      };

      try {
        const value = await promise;
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- options, or a function that builds them.
        settle(
          "success",
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- `success` is options or a function of the value, by contract.
          typeof success === "function" ? success(value) : success
        );

        return value;
        // oxlint-disable-next-line sonarjs/variable-name -- `error` is the option above.
      } catch (error_) {
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as above.
        settle("error", typeof error === "function" ? error(error_) : error);

        throw error_;
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    add,
    update,
  };
};

export { createToastManager };

export type {
  ToastCloseReason,
  ToastManager,
  ToastObject,
  ToastOptions,
  ToastPromiseOptions,
};
