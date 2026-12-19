import { useMemo, useSyncExternalStore } from "react";

import { editorReferenceItem } from "#editor/reference/commands";
import type { EditorReference } from "#editor/reference/core";
import type { EditorSuggestionSources } from "#editor/suggestion/source";
import type { ReferencePreviewResolver } from "#reference-preview/core";

import { useFiles, noop } from "./attachments";

const empty: readonly EditorReference[] = [];
const noFiles = () => empty;

const useReferenceFiles = () => {
  const manager = useFiles()?.manager;
  const read = manager?.attachments ?? noFiles;

  return useSyncExternalStore(manager?.subscribe ?? noop, read, read);
};

const useComposerResolver = (
  resolve?: ReferencePreviewResolver
): ReferencePreviewResolver => {
  const manager = useFiles()?.manager;
  const files = useReferenceFiles();

  // Each file's status and whole percent sent, so progress redraws without a render per byte.
  const snapshot = () =>
    files
      .map((file) => {
        const upload = manager?.uploads.get(file.id);

        const percent =
          upload && upload.total > 0
            ? Math.floor((upload.loaded / upload.total) * 100)
            : "";

        return `${String(manager?.status(file))}:${String(percent)}`;
      })
      .join(",");

  const statuses = useSyncExternalStore(
    manager?.subscribe ?? noop,
    snapshot,
    snapshot
  );

  // Resolve only current attachments. Detached uploads remain in memory for Undo.
  return useMemo(() => {
    const values = statuses.split(",");

    const states = new Map(
      files.map((file, index) => {
        const [status, percent = ""] = values[index]?.split(":") ?? [];

        return [file.id, { status, percent }];
      })
    );

    const resolveFile: ReferencePreviewResolver = (reference) => {
      if (!manager || reference.scope !== manager.scope) {
        return resolve?.(reference);
      }

      const { status, percent } = states.get(reference.id) ?? {};

      if (status === undefined || status === "missing") {
        return { status: "unavailable" };
      }

      const upload = manager.uploads.get(reference.id);

      if (status === "failed") {
        return {
          status: "failed",
          retry: () => {
            manager.uploads.retry(reference.id);
          },
        };
      }

      if (status !== "ready") {
        return {
          status: "loading",
          progress: percent === "" ? undefined : Number(percent) / 100,
        };
      }

      const url =
        upload?.file.type.startsWith("image/") === true
          ? manager.uploads.previewUrl(reference.id)
          : null;

      return {
        status: "ready",
        source: "Attached",
        thumbnail: url ?? undefined,
        image: url === null ? undefined : { src: url, alt: "" },
      };
    };

    return resolveFile;
  }, [manager, files, statuses, resolve]);
};

const useReferenceSources = (
  sources: EditorSuggestionSources,
  context: readonly EditorReference[] = empty
) => {
  const files = useReferenceFiles();

  return useMemo(() => {
    const references = [...files, ...context];

    if (!references.length) {
      return sources;
    }

    const existing = sources["@"];

    const local = references.map((reference) => editorReferenceItem(reference));

    return {
      ...sources,
      "@": { ...(existing ?? { items: [] }), allowSpaces: true, local },
    };
  }, [files, context, sources]);
};

export { useComposerResolver, useReferenceSources };
