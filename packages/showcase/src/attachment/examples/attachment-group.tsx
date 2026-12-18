import {
  Lightbox,
  LightboxGallery,
  LightboxTrigger,
} from "@erbium/ui/blocks/lightbox";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
} from "@erbium/ui/components/attachment";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import type { IconProps } from "@erbium/ui/components/icon";
import { useRef, useState } from "react";

interface FileItem {
  kind: "file";
  name: string;
  meta: string;
  icon: IconProps["name"];
}

interface ImageItem {
  kind: "image";
  name: string;
  meta: string;
  alt: string;
  src: string;
}

const items: (FileItem | ImageItem)[] = [
  {
    icon: "file-text",
    kind: "file",
    meta: "PDF · 1.4 MB",
    name: "briefing-notes.pdf",
  },
  {
    alt: "A workspace with long desks and hanging lights",
    kind: "image",
    meta: "PNG · 820 KB",
    name: "workspace.png",
    src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72",
  },
  { icon: "table", kind: "file", meta: "CSV · 18 KB", name: "customers.csv" },
  {
    alt: "A plant-filled desk by large windows",
    kind: "image",
    meta: "JPG · 1.1 MB",
    name: "desk-reference.jpg",
    src: "https://images.unsplash.com/photo-1497215728101-856f4ea42174",
  },
  {
    icon: "file-code",
    kind: "file",
    meta: "TSX · 12 KB",
    name: "renderer.tsx",
  },
];

export default function AttachmentGroupExample() {
  const [attached, setAttached] = useState(items);
  const added = useRef(0);

  // The lightbox holds only the images.
  const images = attached.filter(
    (item): item is ImageItem => item.kind === "image"
  );

  const remove = (name: string) => {
    setAttached(attached.filter((item) => item.name !== name));
  };

  return (
    <Lightbox>
      <div className="mx-auto grid w-full max-w-sm gap-related py-12">
        {/* Attachments scale in as they are added and out as they are removed. */}
        <AttachmentGroup className="w-full">
          {attached.map((item) => (
            <Attachment key={item.name} className="w-64">
              {item.kind === "file" ? (
                <AttachmentMedia>
                  <Icon name={item.icon} />
                </AttachmentMedia>
              ) : (
                <LightboxTrigger
                  aria-label={`Open ${item.name}`}
                  className="cursor-zoom-in"
                  itemId={item.src}
                  render={<AttachmentTrigger />}
                >
                  {({ imageRef }) => (
                    <AttachmentMedia variant="image">
                      <img
                        alt={item.alt}
                        height={80}
                        ref={imageRef}
                        src={`${item.src}?auto=format&fit=crop&w=80&h=80&q=80`}
                        width={80}
                      />
                    </AttachmentMedia>
                  )}
                </LightboxTrigger>
              )}
              <AttachmentContent>
                <AttachmentTitle>{item.name}</AttachmentTitle>
                <AttachmentDescription>{item.meta}</AttachmentDescription>
              </AttachmentContent>
              <AttachmentRemove
                aria-label={`Remove ${item.name}`}
                onClick={() => {
                  remove(item.name);
                }}
              />
            </Attachment>
          ))}
        </AttachmentGroup>
        <Button
          className="justify-self-start"
          variant="outline"
          size="sm"
          onClick={() => {
            added.current += 1;
            setAttached([
              {
                icon: "file-text",
                kind: "file",
                meta: "TXT · 2 KB",
                name: `notes-${added.current}.txt`,
              },
              ...attached,
            ]);
          }}
        >
          <Icon name="plus" />
          Attach file
        </Button>
      </div>

      <LightboxGallery
        label="Attached images"
        items={images.map((image) => ({
          id: image.src,
          label: image.name,
          alt: image.alt,
          width: 1800,
          height: 1350,
          src: `${image.src}?auto=format&fit=crop&w=1800&h=1350&q=85`,
        }))}
      />
    </Lightbox>
  );
}
