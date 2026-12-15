import { useAttachments } from "@erbium-ui/react/attachment-manager";
import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import type { EditorSuggestionSources } from "@erbium-ui/react/editor";
import {
  editorReferenceKey,
  editorReferenceItem,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { createContext, use, useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { ReferencePreview } from "./reference-preview";
import type { ReferencePreviewResolver } from "./reference-preview";

const References = createContext<readonly EditorReference[]>([]);
const useComposerReferences = () => use(References);

const ComposerReferences = ({
  manager,
  children,
  resolve,
  context,
}: {
  manager: AttachmentManager;
  children: ReactNode;
  resolve?: ReferencePreviewResolver;
  context?: readonly EditorReference[];
}) => {
  const files = useAttachments(manager);
  const items = useMemo(() => [...files, ...(context ?? [])], [files, context]);
  // Only status changes affect a preview. Byte progress belongs to the upload card.
  const snapshot = () => files.map((file) => manager.status(file)).join(",");
  const statuses = useSyncExternalStore(manager.subscribe, snapshot, snapshot);

  const resolver = useMemo(() => {
    const lookup: ReferencePreviewResolver = (reference) => {
      if (reference.scope !== manager.scope) {
        return resolve?.(reference);
      }

      const upload = manager.uploads.get(reference.id);

      if (!upload) {
        return { status: "unavailable" };
      }

      if (upload.status === "error" || upload.status === "canceled") {
        return { status: "failed" };
      }

      if (upload.status !== "done") {
        return { status: "loading" };
      }

      const url = upload.file.type.startsWith("image/")
        ? manager.uploads.previewUrl(reference.id)
        : null;

      return {
        status: "ready",
        source: "Attached",
        thumbnail: url ?? undefined,
        image: url === null ? undefined : { src: url, alt: "" },
      };
    };

    return { lookup, statuses };
  }, [manager, resolve, statuses]);

  return (
    <References value={items}>
      <ReferencePreview resolve={resolver.lookup}>{children}</ReferencePreview>
    </References>
  );
};

const withReferences = (
  sources: EditorSuggestionSources,
  references: readonly EditorReference[]
) => {
  if (!references.length) {
    return sources;
  }

  const existing = sources["@"];

  const local = {
    id: "composer-context",
    label: "Context",
    items: references.map((reference) => editorReferenceItem(reference)),
  };

  const host =
    existing && !("providers" in existing)
      ? [{ ...existing, id: "host", label: "Results" }]
      : [];

  const providers =
    existing && "providers" in existing ? existing.providers : host;

  return {
    ...sources,
    "@": {
      allowSpaces: existing?.allowSpaces ?? true,
      providers: [local, ...providers],
    },
  };
};

const referenceScope = (scope: string, items: readonly EditorReference[]) =>
  JSON.stringify([scope, ...items.map(editorReferenceKey)]);

export {
  References,
  ComposerReferences,
  useComposerReferences,
  withReferences,
  referenceScope,
};
