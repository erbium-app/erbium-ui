import { Composer } from "@erbium/ui/blocks/composer";
import {
  Lightbox,
  LightboxGallery,
  LightboxTrigger,
  useLightboxContext,
} from "@erbium/ui/blocks/lightbox";
import { useLayoutEffect, useRef, useState } from "react";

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

// The box. `Composer.Root` holds the draft, so the box can render anywhere inside it.
const Box = () => (
  <Composer.Frame>
    <Composer.Beam />
    <Composer.Input placeholder="Describe a change" />
    <Composer.Toolbar>
      <Composer.Submit />
    </Composer.Toolbar>
  </Composer.Frame>
);

interface Size {
  width: number;
  height: number;
}

/*
 * The box's place under the images. While one is open the box moves into the lightbox and the
 * dock keeps its height, so nothing behind the lightbox moves. The place holding the box carries
 * data-lightbox-companion, so the lightbox's transition moves the box from one place to the other.
 */
const Dock = ({
  size,
  onResize,
}: {
  size: Size | undefined;
  onResize: (size: Size) => void;
}) => {
  const { open } = useLightboxContext();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (element && !open) {
      onResize({ height: element.offsetHeight, width: element.offsetWidth });
    }
  }, [open, onResize]);

  return (
    <div
      ref={ref}
      data-lightbox-companion={open ? undefined : ""}
      style={open ? { height: size?.height } : undefined}
    >
      {open ? null : <Box />}
    </div>
  );
};

/*
 * The box's place in the lightbox. It takes the box's size as soon as the lightbox mounts, before
 * the image is fitted above it, and the box arrives with the open transition.
 */
const LightboxBox = ({ size }: { size: Size | undefined }) => {
  const { open } = useLightboxContext();

  return (
    <div className="flex w-full justify-center pb-4">
      <div
        data-lightbox-companion={open ? "" : undefined}
        className="w-full max-w-lg text-start"
        style={{ height: open ? undefined : size?.height, width: size?.width }}
      >
        {open ? <Box /> : null}
      </div>
    </div>
  );
};

export default function LightboxComposerExample() {
  const [sent, setSent] = useState("");
  const [size, setSize] = useState<Size>();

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
        <Dock size={size} onResize={setSize} />
        <LightboxGallery items={images} label="Generated images">
          <LightboxBox size={size} />
        </LightboxGallery>
      </Lightbox>
      {sent ? <p className="text-muted-foreground">Sent: {sent}</p> : null}
    </Composer.Root>
  );
}
