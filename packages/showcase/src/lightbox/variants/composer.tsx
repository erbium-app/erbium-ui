import { Composer } from "@erbium/ui/blocks/composer";
import {
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  LightboxTrigger,
} from "@erbium/ui/blocks/lightbox";
import { useState } from "react";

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

// The box. `Composer.Root` holds the draft, so the box keeps it wherever it renders.
const Box = () => (
  <Composer.Frame>
    <Composer.Beam />
    <Composer.Input placeholder="Describe a change" />
    <Composer.Toolbar>
      <Composer.Submit />
    </Composer.Toolbar>
  </Composer.Frame>
);

export default function LightboxComposerExample() {
  const [sent, setSent] = useState("");

  return (
    <Composer.Root
      scopeKey="lightbox"
      label="Prompt"
      className="grid w-full max-w-lg gap-group"
      onSubmit={({ markdown }) => {
        setSent(markdown);
      }}
    >
      <Lightbox>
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
      </Lightbox>
      {sent ? <p className="text-muted-foreground">Sent: {sent}</p> : null}
    </Composer.Root>
  );
}
