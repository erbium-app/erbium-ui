import { Button } from "@erbium/ui/components/button";
import { useEditorInstance } from "@erbium/ui/editor/editor";
import { useSyncExternalStore } from "react";

// What the agent's tools can do.
const starters = [
  "List the workspace files",
  "Explain how the workspace is organized",
  "Generate an image of a lighthouse at dusk",
];

const useDraftText = () => {
  const editor = useEditorInstance();

  return useSyncExternalStore(
    (onChange) => {
      editor?.on("transaction", onChange);

      return () => {
        editor?.off("transaction", onChange);
      };
    },
    () => editor?.getText().trim() ?? "",
    () => ""
  );
};

const Starters = () => {
  const editor = useEditorInstance();
  const text = useDraftText().toLowerCase();

  const matching = starters.filter((starter) => {
    const candidate = starter.toLowerCase();

    return candidate !== text && candidate.includes(text);
  });

  return (
    // It keeps its row when nothing matches, so the box above stays where it is.
    <div className="mx-auto flex min-h-control-sm w-full max-w-3xl flex-wrap gap-related px-6">
      {matching.map((starter) => (
        <Button
          key={starter}
          size="sm"
          variant="outline"
          onClick={() => {
            editor
              ?.chain()
              .focus()
              .selectAll()
              .insertContent({ text: starter, type: "text" })
              .run();
          }}
        >
          {starter}
        </Button>
      ))}
    </div>
  );
};

/** Prompts to begin a chat with. They fill the draft, and what is typed narrows them down. */
export const ComposerStarters = ({ shown }: { shown: boolean }) =>
  shown ? <Starters /> : null;
