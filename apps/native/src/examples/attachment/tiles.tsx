import {
  Attachment,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
} from "@erbium/ui-native/components/attachment";
import { Icon } from "@erbium/ui-native/components/icon";

const icons = ["image-01", "file-code", "table", "audio-lines"] as const;

const Example = () => (
  <AttachmentGroup>
    {icons.map((name) => (
      <Attachment key={name}>
        <AttachmentMedia>
          <Icon name={name} />
        </AttachmentMedia>
        <AttachmentRemove />
      </Attachment>
    ))}
  </AttachmentGroup>
);

export default Example;
