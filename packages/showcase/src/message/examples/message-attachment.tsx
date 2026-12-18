import {
  Lightbox,
  LightboxTrigger,
  LightboxGallery,
} from "@erbium/ui/blocks/lightbox";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@erbium/ui/components/attachment";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Icon } from "@erbium/ui/components/icon";
import { Message, MessageContent } from "@erbium/ui/components/message";

const images = [
  {
    id: "workspace",
    label: "Workspace",
    src: "https://images.unsplash.com/photo-1497366754035-f200968a6e72",
  },
  {
    id: "desk",
    label: "Desk",
    src: "https://images.unsplash.com/photo-1497215728101-856f4ea42174",
  },
].map(({ src, ...image }) => ({
  ...image,
  width: 1600,
  height: 1200,
  src: `${src}?auto=format&fit=crop&w=1600&h=1200`,
  thumbnail: `${src}?auto=format&fit=crop&w=480&h=360`,
}));

export default function MessageAttachmentExample() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-section py-12">
      <Message align="end">
        <MessageContent>
          <Lightbox>
            <AttachmentGroup aria-label="Message attachments">
              {images.map(({ id, label, thumbnail }) => (
                <Attachment key={id} orientation="vertical" className="w-32">
                  <LightboxTrigger
                    itemId={id}
                    aria-label={`Preview ${label}`}
                    render={<AttachmentTrigger />}
                  >
                    {({ imageRef }) => (
                      <AttachmentMedia variant="image">
                        <img
                          ref={imageRef}
                          src={thumbnail}
                          width={480}
                          height={360}
                          alt=""
                        />
                      </AttachmentMedia>
                    )}
                  </LightboxTrigger>
                </Attachment>
              ))}
            </AttachmentGroup>
            <LightboxGallery label="Message images" items={images} />
          </Lightbox>
          <Bubble>
            <BubbleContent>
              Here are the images. Can you add the workspace photo to the PDF?
              Use it for the cover page.
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
      <Message>
        <MessageContent>
          <Bubble variant="muted">
            <BubbleContent>
              Done. Here&apos;s the PDF with the image added as the cover page.
            </BubbleContent>
          </Bubble>
          <Attachment>
            <AttachmentMedia>
              <Icon name="file-text" />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>sales-dashboard.pdf</AttachmentTitle>
              <AttachmentDescription>PDF · 2.4 MB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              <AttachmentAction
                type="button"
                title="Download"
                aria-label="Download"
                size="icon-sm"
                variant="secondary"
              >
                <Icon name="download-01" />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        </MessageContent>
      </Message>
      <Message align="end">
        <MessageContent>
          <Bubble>
            <BubbleContent>Thanks. Looks good.</BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    </div>
  );
}
