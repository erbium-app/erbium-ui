import { FileLink } from "@erbium/ui/blocks/file-link";

export default function UnavailableExample() {
  return (
    <FileLink
      file={{ fileId: "draft.pdf", mediaType: "application/pdf", bytes: 2400 }}
      resolveFile={async () => {
        // oxlint-disable-next-line promise/avoid-new -- simulate the storage lookup in this example.
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 600);
        });

        throw new Error("Access denied");
      }}
      fallback="Ask the owner for access to this draft."
    />
  );
}
