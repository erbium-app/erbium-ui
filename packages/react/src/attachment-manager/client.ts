import * as React from "react";

import { useStableCallback } from "#internal/use-stable-callback";

import { createAttachmentManager, defaultAttachmentKind } from "./core";
import type {
  AttachmentManager,
  AttachmentManagerOptions,
  AttachmentReference,
  AttachmentStatus,
} from "./core";

/**
 * An attachment manager owned by the component. It is created once for its scope and cleared on
 * unmount; a new `scope` starts a new manager, so files never cross drafts. The latest `upload`
 * and `kind` apply to files added afterwards; `concurrency` and `duplicates` are read when a
 * manager is created.
 */
const useAttachmentManager = <Result = unknown>({
  scope,
  upload,
  kind = defaultAttachmentKind,
  duplicates,
  concurrency,
}: AttachmentManagerOptions<Result>): AttachmentManager<Result> => {
  const kindOf = useStableCallback(kind);
  const send = useStableCallback(upload);

  const create = (key: string) =>
    createAttachmentManager<Result>({
      kind: kindOf,
      scope: key,
      upload: send,
      concurrency,
      duplicates,
    });

  const [manager, setManager] = React.useState(() => create(scope));

  if (manager.scope !== scope) {
    setManager(create(scope));
  }

  React.useEffect(
    () => () => {
      manager.clear();
    },
    [manager]
  );

  return manager;
};

/** The attached references in order. Re-renders when the list changes, not on progress. */
const useAttachments = (
  manager: AttachmentManager
): readonly AttachmentReference[] =>
  React.useSyncExternalStore(
    manager.subscribe,
    manager.attachments,
    manager.attachments
  );

/** One attachment's status, re-rendering only when it changes. */
const useAttachmentStatus = (
  manager: AttachmentManager,
  reference: Pick<AttachmentReference, "scope" | "id">
): AttachmentStatus => {
  const read = () => manager.status(reference);

  return React.useSyncExternalStore(manager.subscribe, read, read);
};

export { useAttachmentManager, useAttachments, useAttachmentStatus };
