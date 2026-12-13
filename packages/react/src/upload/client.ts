import * as React from "react";

import { useStableCallback } from "#internal/use-stable-callback";

import { createUploadStore } from "./core";
import type { Upload, UploadHandler, UploadStore } from "./core";

interface UseUploadStoreOptions<Result> {
  /** Sends one file. The latest function is used for each new attempt. */
  upload: UploadHandler<Result>;
  /** How many files upload at once. Read once, when the store is created. */
  concurrency?: number;
}

/**
 * An upload store owned by the component: created once and cleared on unmount, which aborts
 * running uploads and revokes previews.
 */
const useUploadStore = <Result = unknown>({
  upload,
  concurrency,
}: UseUploadStoreOptions<Result>): UploadStore<Result> => {
  const send = useStableCallback(upload);

  // oxlint-disable-next-line react/hook-use-state -- the store is created once and never replaced; it changes through its own actions.
  const [store] = React.useState(() =>
    createUploadStore<Result>({
      concurrency,
      upload: send,
    })
  );

  React.useEffect(
    () => () => {
      store.clear();
    },
    [store]
  );

  return store;
};

/** The ids of every upload in order. Re-renders only when uploads are added or removed. */
const useUploadIds = (store: UploadStore) =>
  React.useSyncExternalStore(store.subscribe, store.ids, store.ids);

/** One upload, re-rendering only when it changes, such as on progress. */
const useUpload = <Result>(
  store: UploadStore<Result>,
  id: string
): Upload<Result> | undefined => {
  const read = () => store.get(id);

  return React.useSyncExternalStore(store.subscribe, read, read);
};

export { useUpload, useUploadIds, useUploadStore };

export type { UseUploadStoreOptions };
