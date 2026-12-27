import { FileLink } from "@erbium/ui/blocks/file-link";

const notes = { fileId: "notes.txt", mediaType: "text/plain", bytes: 12 };

export default function FileLinkExample() {
  return (
    <FileLink
      file={notes}
      resolveFile={async (file) => {
        // oxlint-disable-next-line promise/avoid-new -- simulate the storage lookup in this example.
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 600);
        });

        const blob = new Blob(["Hello world!"], { type: file.mediaType });

        // oxlint-disable-next-line react-doctor/no-create-object-url-without-revoke -- FileLink releases the URL.
        return URL.createObjectURL(blob);
      }}
    />
  );
}
