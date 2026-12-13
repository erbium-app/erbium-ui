import { useUploadIds, useUploadStore } from "@erbium-ui/react/upload";
import {
  Dropzone,
  DropzoneArea,
  DropzoneDescription,
  DropzoneTitle,
  UploadAttachment,
} from "@erbium/ui/blocks/dropzone";
import { useState } from "react";

import { simulateUpload } from "#uploading";

export default function DropzoneOverviewExample() {
  const uploads = useUploadStore({ upload: simulateUpload });
  const ids = useUploadIds(uploads);
  const [rejected, setRejected] = useState<string[]>([]);

  return (
    <div className="flex w-full max-w-md flex-col gap-related">
      <Dropzone
        accept="image/*,.pdf"
        maxSize={10_000_000}
        onFiles={(files, details) => {
          uploads.add(files);
          setRejected(details.rejected.map(({ file }) => file.name));
        }}
      >
        <DropzoneArea>
          <DropzoneTitle>Drop files or click to upload</DropzoneTitle>
          <DropzoneDescription>Images or PDF, up to 10 MB</DropzoneDescription>
        </DropzoneArea>
      </Dropzone>
      {/* Mounted while empty, so screen readers announce what was left out. */}
      <output className="block text-metadata text-error empty:hidden">
        {rejected.length > 0 && `Not added: ${rejected.join(", ")}`}
      </output>
      {ids.map((id) => (
        <UploadAttachment key={id} store={uploads} id={id} className="w-full" />
      ))}
    </div>
  );
}
