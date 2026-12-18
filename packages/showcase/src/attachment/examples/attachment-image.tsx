import {
  Lightbox,
  LightboxCaption,
  LightboxClose,
  LightboxContent,
  LightboxFooter,
  LightboxHeader,
  LightboxItem,
  LightboxMedia,
  LightboxNext,
  LightboxPrevious,
  LightboxSlide,
  LightboxSlides,
  LightboxStepIndicator,
  LightboxTrigger,
  LightboxZoom,
  LightboxZoomIn,
  LightboxZoomOut,
} from "@erbium/ui/blocks/lightbox";
import {
  Attachment,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTrigger,
} from "@erbium/ui/components/attachment";

const images = [
  {
    alt: "A workspace with long desks and hanging lights",
    name: "workspace.png",
    src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72",
  },
  {
    alt: "A plant-filled desk by large windows",
    name: "desk-reference.jpg",
    src: "https://images.unsplash.com/photo-1497215728101-856f4ea42174",
  },
  {
    alt: "An office with a central table and chairs",
    name: "office-reference.jpg",
    src: "https://images.unsplash.com/photo-1497366811353-6870744d04b2",
  },
];

export default function AttachmentImageExample() {
  return (
    <Lightbox>
      <div className="mx-auto w-full max-w-sm py-12">
        <AttachmentGroup className="w-full">
          {images.map((image) => (
            <Attachment key={image.name} tooltip={image.name}>
              <LightboxTrigger
                aria-label={`Open ${image.name}`}
                className="cursor-zoom-in"
                itemId={image.src}
                render={<AttachmentTrigger />}
              >
                {({ imageRef }) => (
                  <AttachmentMedia variant="image">
                    <img
                      alt={image.alt}
                      height={112}
                      ref={imageRef}
                      src={`${image.src}?auto=format&fit=crop&w=112&h=112&q=80`}
                      width={112}
                    />
                  </AttachmentMedia>
                )}
              </LightboxTrigger>
              <AttachmentRemove aria-label={`Remove ${image.name}`} />
            </Attachment>
          ))}
        </AttachmentGroup>
      </div>

      <LightboxContent aria-label="Attached images">
        <LightboxSlides
          aria-label="Attached images"
          aria-roledescription="carousel"
        >
          {images.map((image, index) => (
            <LightboxSlide key={image.name}>
              <LightboxItem
                aria-label={`${index + 1} of ${images.length}`}
                aria-roledescription="slide"
                caption={image.name}
                index={index}
                itemId={image.src}
              >
                <LightboxZoom>
                  <LightboxMedia height={1350} width={1800}>
                    <img
                      alt={image.alt}
                      height={1350}
                      src={`${image.src}?auto=format&fit=crop&w=1800&h=1350&q=85`}
                      width={1800}
                    />
                  </LightboxMedia>
                </LightboxZoom>
              </LightboxItem>
            </LightboxSlide>
          ))}
        </LightboxSlides>

        <LightboxHeader className="grid grid-cols-[1fr_auto_1fr]">
          <div />
          <LightboxStepIndicator labels={images.map((image) => image.name)} />
          <div className="flex items-center gap-related justify-self-end">
            <LightboxZoomOut />
            <LightboxZoomIn />
            <LightboxClose />
          </div>
        </LightboxHeader>

        <LightboxPrevious />
        <LightboxNext />

        <LightboxFooter>
          <LightboxCaption />
        </LightboxFooter>
      </LightboxContent>
    </Lightbox>
  );
}
