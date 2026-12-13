import { useUploadIds, useUploadStore } from "@erbium-ui/react/upload";
import {
  Dropzone,
  DropzoneArea,
  DropzoneDescription,
  DropzoneTitle,
  UploadAttachment,
} from "@erbium/ui/blocks/dropzone";
import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@erbium/ui/components/dialog";

import { simulateUpload } from "#uploading";

const LibraryUpload = () => {
  const uploads = useUploadStore({ upload: simulateUpload });
  const ids = useUploadIds(uploads);

  return (
    <DialogContent className="flex flex-col gap-related">
      {/* While the dialog is open, files dropped anywhere on the page land here. */}
      <Dropzone
        target="page"
        onFiles={(files) => {
          uploads.add(files);
        }}
      >
        <DropzoneArea>
          <DropzoneTitle>Drop files anywhere</DropzoneTitle>
          <DropzoneDescription>or click to choose</DropzoneDescription>
        </DropzoneArea>
      </Dropzone>
      {ids.map((id) => (
        <UploadAttachment key={id} store={uploads} id={id} className="w-full" />
      ))}
    </DialogContent>
  );
};

export default function DropzoneDialogExample() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Upload to library
      </DialogTrigger>
      <DialogPanel>
        <DialogHeader>
          <DialogTitle>Upload to library</DialogTitle>
        </DialogHeader>
        <LibraryUpload />
      </DialogPanel>
    </Dialog>
  );
}
