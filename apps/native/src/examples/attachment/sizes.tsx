import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@erbium/ui-native/components/attachment";
import { Icon } from "@erbium/ui-native/components/icon";
import { View } from "react-native";

const sizes = ["xs", "sm", "default"] as const;

const Example = () => (
  <View className="items-center gap-group">
    {sizes.map((size) => (
      <Attachment className="self-center" key={size} size={size}>
        <AttachmentMedia>
          <Icon name="file-text" />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>notes.txt</AttachmentTitle>
          {size === "xs" ? null : (
            <AttachmentDescription>12 KB</AttachmentDescription>
          )}
        </AttachmentContent>
      </Attachment>
    ))}
  </View>
);

export default Example;
