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
  Cropper,
  CropperControls,
  CropperFrame,
  CropperImage,
  CropperViewport,
  useCropper,
} from "@erbium/ui/components/cropper";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@erbium/ui/components/dialog";
import { useState } from "react";

import { simulateUpload } from "#uploading";
import { useObjectUrl } from "#use-object-url";

const Upload = ({ onCrop }: { onCrop: (file: File) => void }) => {
  const { state, actions } = useCropper();

  return (
    <Button
      disabled={!state.ready}
      onClick={async () => {
        const blob = await actions.getBlob({
          maxSize: { width: 1500 },
          type: "image/webp",
        });

        onCrop(new File([blob], "cover.webp", { type: blob.type }));
      }}
    >
      Upload
    </Button>
  );
};

export default function CropperUploadExample() {
  const uploads = useUploadStore({ upload: simulateUpload });
  const ids = useUploadIds(uploads);
  const [url, showPicked] = useObjectUrl();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-96 max-w-full flex-col gap-related">
      <Dropzone
        accept="image/*"
        maxFiles={1}
        onFiles={([file]) => {
          if (file !== undefined) {
            showPicked(file);
            setOpen(true);
          }
        }}
      >
        <DropzoneArea>
          <DropzoneTitle>Add a cover image</DropzoneTitle>
          <DropzoneDescription>Drop or click to choose</DropzoneDescription>
        </DropzoneArea>
      </Dropzone>
      {ids.map((id) => (
        <UploadAttachment key={id} store={uploads} id={id} className="w-full" />
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPanel className="sm:max-w-lg">
          <Cropper aspectRatio={3} className="contents">
            <DialogHeader>
              <DialogTitle>Crop cover</DialogTitle>
            </DialogHeader>
            <DialogContent className="flex flex-col gap-related">
              <CropperViewport aria-label="Crop cover" className="h-56">
                {url === null ? null : <CropperImage src={url} />}
                <CropperFrame />
              </CropperViewport>
              <CropperControls />
            </DialogContent>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancel
              </DialogClose>
              <Upload
                onCrop={(file) => {
                  uploads.add([file]);
                  setOpen(false);
                }}
              />
            </DialogFooter>
          </Cropper>
        </DialogPanel>
      </Dialog>
    </div>
  );
}
