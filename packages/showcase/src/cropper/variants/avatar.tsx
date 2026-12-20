import { Dropzone } from "@erbium-ui/react/dropzone";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Button } from "@erbium/ui/components/button";
import {
  Cropper,
  CropperControls,
  CropperFrame,
  CropperImage,
  CropperViewport,
  CropperZoom,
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
import { Icon } from "@erbium/ui/components/icon";
import { useState } from "react";

import { useObjectUrl } from "#use-object-url";

const UsePhoto = ({ onCrop }: { onCrop: (blob: Blob) => void }) => {
  const { state, actions } = useCropper();

  return (
    <Button
      disabled={!state.ready}
      onClick={async () => {
        onCrop(
          await actions.getBlob({
            maxSize: { height: 512, width: 512 },
            type: "image/webp",
          })
        );
      }}
    >
      Use photo
    </Button>
  );
};

export default function CropperAvatarExample() {
  const [pickedUrl, showPicked] = useObjectUrl();
  const [avatarUrl, showAvatar] = useObjectUrl();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center gap-related">
      <Avatar size="lg">
        {avatarUrl === null ? null : (
          <AvatarImage src={avatarUrl} alt="Profile photo" />
        )}
        <AvatarFallback>
          <Icon name="user" />
        </AvatarFallback>
      </Avatar>
      <Dropzone.Root
        accept="image/*"
        maxFiles={1}
        onFiles={([file]) => {
          if (file !== undefined) {
            showPicked(file);
            setOpen(true);
          }
        }}
      >
        <Dropzone.Trigger render={<Button variant="outline" />}>
          Change photo
        </Dropzone.Trigger>
      </Dropzone.Root>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPanel>
          {/* `contents` keeps the dialog's layout while the footer reads the cropper. */}
          <Cropper aspectRatio={1} className="contents">
            <DialogHeader>
              <DialogTitle>Edit profile photo</DialogTitle>
            </DialogHeader>
            <DialogContent className="flex flex-col gap-related">
              <CropperViewport aria-label="Crop profile photo">
                {pickedUrl === null ? null : <CropperImage src={pickedUrl} />}
                <CropperFrame className="rounded-full" />
              </CropperViewport>
              <CropperControls>
                <CropperZoom />
              </CropperControls>
            </DialogContent>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancel
              </DialogClose>
              <UsePhoto
                onCrop={(blob) => {
                  showAvatar(blob);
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
