import {
  createContext,
  use,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import type {
  AttachmentManager,
  AttachmentManagerOptions,
} from "#attachment-manager/core";
import { DropzoneRoot } from "#dropzone/parts";
import type { DropzoneRootProps } from "#dropzone/parts";
import { useEditorAttachments } from "#editor/attachments";
import { useEditorInstance, useEditorReadOnly } from "#editor/context";
import { readEditorAttachments } from "#editor/reference/core";
import { missingContext } from "#internal/dom";

type Zone = Pick<
  DropzoneRootProps,
  "accept" | "maxSize" | "maxFiles" | "target" | "render"
>;

type ComposerFiles<Result> = Zone &
  (
    | (Omit<AttachmentManagerOptions<Result>, "scope"> & { manager?: never })
    | { manager: AttachmentManager<Result>; upload?: never }
  );

const Files = createContext<{
  manager: AttachmentManager;
  zone: Zone;
  intake: ReturnType<typeof useEditorAttachments>;
} | null>(null);

const useFiles = () => use(Files);

const useDraftFiles = (manager?: AttachmentManager, zone?: Zone) => {
  const intake = useEditorAttachments(manager, zone);

  return useMemo(
    () => (manager && zone ? { manager, zone, intake } : null),
    [manager, zone, intake]
  );
};

const ComposerZone = ({ children }: { children: ReactNode }) => {
  const editor = useEditorInstance();
  const readOnly = useEditorReadOnly(editor);

  const { manager, intake, zone } =
    useFiles() ??
    missingContext("ComposerZone", "<Composer.Root attachments={...}>");

  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      manager.sync(readEditorAttachments(editor.state.doc));
    }
  }, [editor, manager]);

  const { accept, maxFiles, maxSize, target, render } = zone;

  return (
    <DropzoneRoot
      accept={accept}
      maxFiles={maxFiles}
      maxSize={maxSize}
      target={target}
      render={render}
      disabled={readOnly || !editor}
      onFiles={(batch, details) => {
        intake.attach(editor, batch, details);
      }}
    >
      {children}
    </DropzoneRoot>
  );
};

const noop = () => () => {
  // No store is mounted for a text-only draft.
};

const useFileBlocker = (manager?: AttachmentManager) => {
  const read = () => manager?.blockers()[0]?.status;

  return useSyncExternalStore(manager?.subscribe ?? noop, read, read);
};

export { Files, useDraftFiles, noop, ComposerZone, useFiles, useFileBlocker };

export type { ComposerFiles };
