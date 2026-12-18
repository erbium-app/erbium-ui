import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { Composer } from "@erbium/ui/blocks/composer";
import {
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  LightboxTrigger,
  useLightboxContext,
} from "@erbium/ui/blocks/lightbox";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";

const images = [
  {
    alt: "A workspace with long desks and hanging lights",
    id: "https://images.unsplash.com/photo-1497366754035-f200968a6e72",
    label: "Studio",
  },
  {
    alt: "A plant-filled office with large windows",
    id: "https://images.unsplash.com/photo-1497366811353-6870744d04b2",
    label: "Office",
  },
].map((image) => ({
  ...image,
  height: 1200,
  src: `${image.id}?auto=format&fit=crop&w=1800&h=1200&q=85`,
  width: 1800,
}));

const references = images.map((image): EditorReference => ({
  id: image.id,
  kind: "image",
  label: image.label,
  scope: "gallery",
}));

const resolve: ReferencePreviewResolver = (reference) => {
  const image = images.find((item) => item.id === reference.id);

  return (
    image && {
      full: { height: image.height, src: image.src, width: image.width },
      image: { alt: image.alt, src: image.src },
      status: "ready",
    }
  );
};

// The box. `Composer.Root` holds the draft, so the box keeps it wherever it renders.
const Box = () => (
  <Composer.Frame>
    <Composer.Beam />
    <Composer.Attachments label="Referenced images" />
    <Composer.Input placeholder="Describe a change" />
    <Composer.Toolbar>
      <Composer.Submit />
    </Composer.Toolbar>
  </Composer.Frame>
);

/*
 * The prompt's state, inside the lightbox so it can read it: the open image is attached from the
 * moment the lightbox mounts, follows paging, and goes when it closes.
 */
const Prompt = ({
  children,
  onSend,
}: {
  children: ReactNode;
  onSend: (markdown: string) => void;
}) => {
  const { mounted, activeIndex } = useLightboxContext();
  const viewing = mounted ? references.at(activeIndex) : undefined;
  const attached = useMemo(() => (viewing ? [viewing] : []), [viewing]);

  return (
    <Composer.Root
      scopeKey="lightbox"
      label="Prompt"
      className="grid w-full max-w-lg gap-group"
      context={references}
      attached={attached}
      resolve={resolve}
      onSubmit={({ markdown }) => {
        onSend(markdown);
      }}
    >
      {children}
    </Composer.Root>
  );
};

export default function LightboxComposerExample() {
  const [sent, setSent] = useState("");

  return (
    <Lightbox>
      <Prompt onSend={setSent}>
        <div className="grid grid-cols-2 gap-related">
          {images.map((image) => (
            <LightboxTrigger
              aria-label={`Open ${image.label}`}
              className="overflow-hidden rounded-lg"
              itemId={image.id}
              key={image.id}
            >
              {({ imageRef }) => (
                <img
                  alt={image.alt}
                  className="aspect-3/2 w-full object-cover"
                  height={240}
                  ref={imageRef}
                  src={`${image.id}?auto=format&fit=crop&w=360&h=240&q=80`}
                  width={360}
                />
              )}
            </LightboxTrigger>
          ))}
        </div>
        {/* Under the images while closed, under the open image while open. */}
        <LightboxCompanion>
          <Box />
        </LightboxCompanion>
        <LightboxGallery items={images} label="Generated images">
          <LightboxCompanionSlot />
        </LightboxGallery>
        {sent ? <p className="text-muted-foreground">Sent: {sent}</p> : null}
      </Prompt>
    </Lightbox>
  );
}
